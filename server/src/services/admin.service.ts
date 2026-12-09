import { FilterQuery } from 'mongoose';
import { Coupon } from '../models/Coupon.js';
import { InventoryTransaction } from '../models/InventoryTransaction.js';
import { IOrder, Order, OrderStatus } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { PriceHistory } from '../models/PriceHistory.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { sendOrderStatusEmail } from './email.service.js';
import { restoreStockForOrder } from './order.service.js';
import { getOrCreateStoreSettings } from './pricing.service.js';
import { formatProductResponse } from './product.service.js';

export async function getDashboardOverview() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const fourteenDaysAgo = new Date(startOfToday.getTime() - 13 * 24 * 60 * 60 * 1000);

  const nonCancelledFilter = {
    orderStatus: { $nin: ['Cancelled', 'Refund Initiated', 'Refunded'] },
  };

  const [
    revenueAgg,
    todayAgg,
    totalOrders,
    pendingOrders,
    totalCustomers,
    bestSellingAgg,
    lowStockProducts,
    salesChartAgg,
    recentOrders,
  ] = await Promise.all([
    Order.aggregate([
      { $match: nonCancelledFilter },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.aggregate([
      { $match: { ...nonCancelledFilter, createdAt: { $gte: startOfToday } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
    ]),
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: { $in: ['Pending', 'Confirmed', 'Processing', 'Packed'] } }),
    User.countDocuments({ role: 'customer' }),
    Order.aggregate([
      { $match: nonCancelledFilter },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.productNameSnapshot' },
          totalUnits: { $sum: '$items.quantity' },
          totalLitres: { $sum: { $multiply: ['$items.volumeLitres', '$items.quantity'] } },
          revenue: { $sum: '$items.totalPrice' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ]),
    Product.find({
      isActive: true,
      $expr: { $lte: ['$stockLitres', '$lowStockThresholdLitres'] },
    }).sort({ stockLitres: 1 }),
    Order.aggregate([
      { $match: { ...nonCancelledFilter, createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(8),
  ]);

  return {
    metrics: {
      totalRevenue: Math.round((revenueAgg[0]?.total || 0) * 100) / 100,
      todaySales: Math.round((todayAgg[0]?.total || 0) * 100) / 100,
      todayOrders: todayAgg[0]?.count || 0,
      totalOrders,
      pendingOrders,
      totalCustomers,
    },
    bestSellingOils: bestSellingAgg,
    lowStockProducts: lowStockProducts.map(formatProductResponse),
    salesChart: salesChartAgg.map((d) => ({
      date: d._id,
      revenue: Math.round(d.revenue * 100) / 100,
      orders: d.orders,
    })),
    recentOrders,
  };
}

export async function updateProductPrice(
  productId: string,
  adminId: string,
  data: { pricePerLitre: number; reason?: string; effectiveAt?: string | null }
) {
  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');

  if (data.effectiveAt) {
    const effectiveDate = new Date(data.effectiveAt);
    if (effectiveDate > new Date()) {
      product.scheduledPriceChange = {
        newPricePerLitre: data.pricePerLitre,
        effectiveAt: effectiveDate,
        scheduledBy: product._id.constructor(adminId) as never,
      };
      await product.save();
      return formatProductResponse(product);
    }
  }

  const oldPrice = product.pricePerLitre;
  product.pricePerLitre = data.pricePerLitre;
  product.scheduledPriceChange = null;
  await product.save();

  await PriceHistory.create({
    product: product._id,
    oldPricePerLitre: oldPrice,
    newPricePerLitre: data.pricePerLitre,
    changedBy: adminId,
    reason: data.reason || 'Admin price update',
    changedAt: new Date(),
  });

  return formatProductResponse(product);
}

export async function getProductPriceHistory(productId?: string) {
  const filter = productId ? { product: productId } : {};
  return PriceHistory.find(filter)
    .populate('product', 'name slug')
    .populate('changedBy', 'name email')
    .sort({ changedAt: -1 })
    .limit(50);
}

export async function adjustProductInventory(
  productId: string,
  adminId: string,
  data: { type: 'restock' | 'manual_adjustment'; litresDelta: number; note: string }
) {
  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');

  const nextStock = Math.round((product.stockLitres + data.litresDelta) * 1000) / 1000;
  if (nextStock < 0) {
    throw new AppError('Resulting stock cannot be negative.', 400, 'INVALID_STOCK');
  }

  product.stockLitres = nextStock;
  await product.save();

  const tx = await InventoryTransaction.create({
    product: product._id,
    type: data.type,
    litresDelta: data.litresDelta,
    balanceAfterLitres: nextStock,
    note: data.note,
    performedBy: adminId,
  });

  return { product: formatProductResponse(product), transaction: tx };
}

export async function getInventoryTransactions(productId?: string) {
  const filter = productId ? { product: productId } : {};
  return InventoryTransaction.find(filter)
    .populate('product', 'name slug')
    .populate('performedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(100);
}

export async function listAdminOrders(query: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const filter: FilterQuery<IOrder> = {};
  if (query.status && query.status !== 'all') {
    filter.orderStatus = query.status as OrderStatus;
  }
  if (query.search && query.search.trim()) {
    const regex = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { orderNumber: regex },
      { 'addressSnapshot.name': regex },
      { 'addressSnapshot.email': regex },
      { 'addressSnapshot.phone': regex },
    ];
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

export async function updateAdminOrderStatus(
  orderId: string,
  adminId: string,
  data: { orderStatus: OrderStatus; note?: string }
) {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const previousStatus = order.orderStatus;
  if (previousStatus === data.orderStatus) {
    return order;
  }

  // Restore stock if transitioning into Cancelled from a non-cancelled state
  if (
    data.orderStatus === 'Cancelled' &&
    !['Cancelled', 'Refund Initiated', 'Refunded'].includes(previousStatus)
  ) {
    await restoreStockForOrder(order, adminId);
  }

  if (data.orderStatus === 'Refund Initiated') {
    order.paymentStatus = 'refund_initiated';
    await Payment.updateMany({ orderId: order._id }, { $set: { status: 'refund_initiated' } });
  } else if (data.orderStatus === 'Refunded') {
    order.paymentStatus = 'refunded';
    await Payment.updateMany({ orderId: order._id }, { $set: { status: 'refunded' } });
  } else if (data.orderStatus === 'Delivered' && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
    await Payment.updateMany({ orderId: order._id }, { $set: { status: 'captured' } });
  }

  order.orderStatus = data.orderStatus;
  order.statusHistory.push({
    status: data.orderStatus,
    note: data.note || `Updated to ${data.orderStatus} by administrator`,
    updatedBy: adminId as never,
    timestamp: new Date(),
  });

  await order.save();
  await sendOrderStatusEmail(order);
  return order;
}

export async function listCustomers(search?: string) {
  const filter: Record<string, unknown> = { role: 'customer' };
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const customers = await User.find(filter).sort({ createdAt: -1 }).limit(100);
  const stats = await Order.aggregate([
    {
      $group: {
        _id: '$customer',
        orderCount: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' },
        lastOrderAt: { $max: '$createdAt' },
      },
    },
  ]);

  const statsMap = new Map(stats.map((s) => [String(s._id), s]));

  return customers.map((c) => {
    const st = statsMap.get(String(c._id));
    return {
      id: String(c._id),
      name: c.name,
      email: c.email,
      phone: c.phone,
      isRestricted: c.isRestricted,
      createdAt: c.createdAt,
      orderCount: st?.orderCount || 0,
      totalSpent: Math.round((st?.totalSpent || 0) * 100) / 100,
      lastOrderAt: st?.lastOrderAt || null,
    };
  });
}

export async function getCustomerDetails(customerId: string) {
  const customer = await User.findById(customerId);
  if (!customer) throw new AppError('Customer not found.', 404, 'USER_NOT_FOUND');

  const orders = await Order.find({ customer: customer._id }).sort({ createdAt: -1 });
  return {
    customer: {
      id: String(customer._id),
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      isRestricted: customer.isRestricted,
      addresses: customer.addresses,
      createdAt: customer.createdAt,
    },
    orders,
  };
}

export async function setCustomerRestriction(customerId: string, isRestricted: boolean) {
  const customer = await User.findById(customerId);
  if (!customer) throw new AppError('Customer not found.', 404, 'USER_NOT_FOUND');
  if (customer.role === 'admin') {
    throw new AppError('Cannot restrict an admin account.', 400, 'CANNOT_RESTRICT_ADMIN');
  }
  customer.isRestricted = isRestricted;
  await customer.save();
  return customer;
}

export async function getAdminReports() {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay.getTime() - 6 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const validFilter = {
    orderStatus: { $nin: ['Cancelled', 'Refund Initiated', 'Refunded'] },
  };

  const [daily, weekly, monthly, productSales, sizeSales, statusBreakdown] = await Promise.all([
    Order.aggregate([
      { $match: { ...validFilter, createdAt: { $gte: startOfDay } } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...validFilter, createdAt: { $gte: startOfWeek } } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...validFilter, createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: validFilter },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productNameSnapshot',
          unitsSold: { $sum: '$items.quantity' },
          litresSold: { $sum: { $multiply: ['$items.volumeLitres', '$items.quantity'] } },
          revenue: { $sum: '$items.totalPrice' },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: validFilter },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.bottleSize',
          unitsSold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.totalPrice' },
        },
      },
      { $sort: { unitsSold: -1 } },
    ]),
    Order.aggregate([
      {
        $group: {
          _id: '$orderStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  return {
    revenue: {
      daily: daily[0] || { revenue: 0, orders: 0 },
      weekly: weekly[0] || { revenue: 0, orders: 0 },
      monthly: monthly[0] || { revenue: 0, orders: 0 },
    },
    productSales,
    sizeSales,
    statusBreakdown,
  };
}

export async function generateOrdersCsv(): Promise<string> {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(1000);
  const headers = [
    'Order Number',
    'Date',
    'Customer Name',
    'Email',
    'Phone',
    'City',
    'Items',
    'Subtotal',
    'Delivery Fee',
    'Discount',
    'Tax',
    'Total Amount',
    'Payment Method',
    'Payment Status',
    'Order Status',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = orders.map((o) => {
    const itemsSummary = o.items
      .map((i) => `${i.productNameSnapshot} (${i.bottleSize}) x${i.quantity}`)
      .join('; ');
    return [
      o.orderNumber,
      o.createdAt.toISOString(),
      o.addressSnapshot.name,
      o.addressSnapshot.email,
      o.addressSnapshot.phone,
      o.addressSnapshot.city,
      itemsSummary,
      o.subtotal,
      o.deliveryFee,
      o.discount,
      o.taxAmount,
      o.totalAmount,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
    ]
      .map(escapeCsv)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export async function updateStoreSettings(data: Record<string, unknown>) {
  const settings = await getOrCreateStoreSettings();
  Object.assign(settings, data);
  await settings.save();
  return settings;
}

export async function listCoupons() {
  return Coupon.find().sort({ createdAt: -1 });
}

export async function createCoupon(data: Record<string, unknown>) {
  return Coupon.create(data);
}

export async function toggleCoupon(couponId: string, isActive: boolean) {
  const coupon = await Coupon.findByIdAndUpdate(couponId, { isActive }, { new: true });
  if (!coupon) throw new AppError('Coupon not found.', 404, 'NOT_FOUND');
  return coupon;
}
