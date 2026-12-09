import crypto from 'crypto';
import { Cart } from '../models/Cart.js';
import { Coupon } from '../models/Coupon.js';
import { InventoryTransaction } from '../models/InventoryTransaction.js';
import { IOrder, Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { BottleSize } from '../utils/bottleSizes.js';
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from './email.service.js';
import { calculateOrderPricing, getOrCreateStoreSettings } from './pricing.service.js';

function generateOrderNumber(): string {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PD-${datePart}-${randPart}`;
}

export async function createOrder(
  userId: string,
  payload: {
    address: {
      name: string;
      phone: string;
      email: string;
      houseAddress: string;
      street: string;
      city: string;
      state: string;
      pinCode: string;
      deliveryInstructions?: string;
    };
    paymentMethod: 'razorpay' | 'cod';
    couponCode?: string | null;
    idempotencyKey?: string;
    items?: Array<{ productId: string; bottleSize: BottleSize; quantity: number }>;
  }
): Promise<IOrder> {
  // Duplicate order prevention
  if (payload.idempotencyKey) {
    const existingOrder = await Order.findOne({
      customer: userId,
      idempotencyKey: payload.idempotencyKey,
    });
    if (existingOrder) {
      return existingOrder;
    }
  }

  const settings = await getOrCreateStoreSettings();
  if (payload.paymentMethod === 'cod' && !settings.codEnabled) {
    throw new AppError('Cash on Delivery is currently disabled.', 400, 'COD_DISABLED');
  }

  let lineInputs: Array<{ productId: string; bottleSize: BottleSize; quantity: number }> = [];
  let usingCart = false;
  let effectiveCoupon = payload.couponCode || null;

  if (payload.items && payload.items.length > 0) {
    lineInputs = payload.items;
  } else {
    const cart = await Cart.findOne({ user: userId });
    if (!cart || cart.items.length === 0) {
      throw new AppError('Your cart is empty.', 400, 'EMPTY_CART');
    }
    usingCart = true;
    effectiveCoupon = effectiveCoupon || cart.couponCode || null;
    lineInputs = cart.items.map((i) => ({
      productId: String(i.product),
      bottleSize: i.bottleSize,
      quantity: i.quantity,
    }));
  }

  const pricing = await calculateOrderPricing(lineInputs, effectiveCoupon, Boolean(effectiveCoupon));

  // Atomic stock deduction per product (aggregate litres across multiple bottle sizes of same product)
  const litresByProduct = new Map<string, { litres: number; qty: number; name: string }>();
  for (const item of pricing.items) {
    const pid = String(item.product._id);
    const prev = litresByProduct.get(pid) || { litres: 0, qty: 0, name: item.product.name };
    prev.litres = Math.round((prev.litres + item.totalLitres) * 1000) / 1000;
    prev.qty += item.quantity;
    litresByProduct.set(pid, prev);
  }

  const deducted: Array<{ productId: string; litres: number; qty: number; balanceAfter: number }> = [];

  try {
    for (const [productId, info] of litresByProduct.entries()) {
      const updated = await Product.findOneAndUpdate(
        { _id: productId, isActive: true, stockLitres: { $gte: info.litres } },
        { $inc: { stockLitres: -info.litres, popularityScore: info.qty } },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          `Insufficient stock for ${info.name}. Please adjust your quantity.`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      deducted.push({
        productId,
        litres: info.litres,
        qty: info.qty,
        balanceAfter: updated.stockLitres,
      });
    }

    const orderStatus = payload.paymentMethod === 'cod' ? 'Confirmed' : 'Pending';
    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: userId,
      addressSnapshot: payload.address,
      items: pricing.items.map((item) => ({
        product: item.product._id,
        productNameSnapshot: item.product.name,
        productSlugSnapshot: item.product.slug,
        productImageSnapshot: item.product.images[0] || '',
        bottleSize: item.bottleSize,
        volumeLitres: item.volumeLitres,
        quantity: item.quantity,
        pricePerLitreSnapshot: item.pricePerLitre,
        unitPriceSnapshot: item.unitPrice,
        totalPrice: item.totalPrice,
      })),
      subtotal: pricing.subtotal,
      deliveryFee: pricing.deliveryFee,
      discount: pricing.discount,
      taxAmount: pricing.taxAmount,
      couponCode: pricing.couponCode,
      totalAmount: pricing.totalAmount,
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'pending',
      orderStatus,
      statusHistory: [
        {
          status: orderStatus,
          note:
            payload.paymentMethod === 'cod'
              ? 'Order confirmed with Cash on Delivery'
              : 'Order created, awaiting online payment',
          timestamp: new Date(),
        },
      ],
      idempotencyKey: payload.idempotencyKey,
    });

    // Record inventory transactions
    await InventoryTransaction.insertMany(
      deducted.map((d) => ({
        product: d.productId,
        type: 'order_deduction',
        litresDelta: -d.litres,
        balanceAfterLitres: d.balanceAfter,
        referenceOrderId: order._id,
        note: `Order ${order.orderNumber}`,
      }))
    );

    if (pricing.couponCode) {
      await Coupon.updateOne({ code: pricing.couponCode }, { $inc: { usedCount: 1 } });
    }

    if (payload.paymentMethod === 'cod') {
      await Payment.create({
        orderId: order._id,
        gateway: 'cod',
        amount: order.totalAmount,
        currency: 'INR',
        status: 'created',
      });
    }

    if (usingCart) {
      await Cart.updateOne({ user: userId }, { $set: { items: [], couponCode: null } });
    }

    await sendOrderConfirmationEmail(order);
    return order;
  } catch (err) {
    // Rollback stock deductions if anything failed before order persistence
    for (const d of deducted) {
      await Product.updateOne(
        { _id: d.productId },
        { $inc: { stockLitres: d.litres, popularityScore: -d.qty } }
      );
    }
    throw err;
  }
}

export async function getCustomerOrders(userId: string) {
  return Order.find({ customer: userId }).sort({ createdAt: -1 });
}

export async function getOrderById(orderId: string, userId: string, isAdmin = false) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  if (!isAdmin && String(order.customer) !== userId) {
    throw new AppError('You do not have permission to view this order.', 403, 'FORBIDDEN');
  }

  const payment = await Payment.findOne({ orderId: order._id }).sort({ createdAt: -1 });
  return { order, payment };
}

export async function restoreStockForOrder(order: IOrder, performedBy?: string) {
  const litresByProduct = new Map<string, number>();
  for (const item of order.items) {
    const pid = String(item.product);
    const total = Math.round((item.volumeLitres * item.quantity) * 1000) / 1000;
    litresByProduct.set(pid, (litresByProduct.get(pid) || 0) + total);
  }

  for (const [productId, litres] of litresByProduct.entries()) {
    const updated = await Product.findByIdAndUpdate(
      productId,
      { $inc: { stockLitres: litres } },
      { new: true }
    );
    if (updated) {
      await InventoryTransaction.create({
        product: productId,
        type: 'order_restore',
        litresDelta: litres,
        balanceAfterLitres: updated.stockLitres,
        referenceOrderId: order._id,
        note: `Stock restored from cancelled order ${order.orderNumber}`,
        performedBy: performedBy || undefined,
      });
    }
  }
}

export async function cancelCustomerOrder(orderId: string, userId: string, reason: string) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  if (String(order.customer) !== userId) {
    throw new AppError('You do not have permission to cancel this order.', 403, 'FORBIDDEN');
  }

  const cancellableStatuses = ['Pending', 'Confirmed', 'Processing'];
  if (!cancellableStatuses.includes(order.orderStatus)) {
    throw new AppError(
      `Order cannot be cancelled once it is ${order.orderStatus}.`,
      400,
      'ORDER_NOT_CANCELLABLE'
    );
  }

  await restoreStockForOrder(order, userId);

  order.cancellationReason = reason;
  if (order.paymentStatus === 'paid') {
    order.orderStatus = 'Refund Initiated';
    order.paymentStatus = 'refund_initiated';
    order.statusHistory.push({
      status: 'Cancelled',
      note: reason,
      timestamp: new Date(),
    });
    order.statusHistory.push({
      status: 'Refund Initiated',
      note: 'Refund initiated automatically upon cancellation of paid order',
      timestamp: new Date(),
    });
    await Payment.updateMany(
      { orderId: order._id, status: 'captured' },
      { $set: { status: 'refund_initiated' } }
    );
  } else {
    order.orderStatus = 'Cancelled';
    order.statusHistory.push({
      status: 'Cancelled',
      note: reason,
      timestamp: new Date(),
    });
  }

  await order.save();
  await sendOrderStatusEmail(order);
  return order;
}
