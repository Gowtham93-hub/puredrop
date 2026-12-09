import crypto from 'crypto';
import { env } from '../config/env.js';
import { isRazorpayConfigured, razorpayClient } from '../config/razorpay.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { AppError } from '../utils/AppError.js';
import { sendOrderStatusEmail, sendPaymentSuccessEmail } from './email.service.js';

export async function createPaymentOrder(orderId: string, userId: string) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  if (String(order.customer) !== userId) {
    throw new AppError('Unauthorized access to order.', 403, 'FORBIDDEN');
  }
  if (order.paymentStatus === 'paid') {
    throw new AppError('Order is already paid.', 400, 'ALREADY_PAID');
  }
  if (order.orderStatus === 'Cancelled') {
    throw new AppError('Cannot pay for a cancelled order.', 400, 'ORDER_CANCELLED');
  }

  const amountPaise = Math.round(order.totalAmount * 100);

  if (isRazorpayConfigured && razorpayClient) {
    const rzpOrder = await razorpayClient.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        orderId: String(order._id),
        orderNumber: order.orderNumber,
      },
    });

    await Payment.create({
      orderId: order._id,
      gateway: 'razorpay',
      gatewayOrderId: rzpOrder.id,
      amount: order.totalAmount,
      currency: 'INR',
      status: 'created',
    });

    return {
      mode: 'razorpay' as const,
      keyId: env.RAZORPAY_KEY_ID,
      razorpayOrderId: rzpOrder.id,
      amount: amountPaise,
      currency: 'INR',
      orderNumber: order.orderNumber,
      prefill: {
        name: order.addressSnapshot.name,
        email: order.addressSnapshot.email,
        contact: order.addressSnapshot.phone,
      },
    };
  }

  // Mock mode strictly disallowed in production
  if (env.IS_PRODUCTION || !env.ENABLE_MOCK_PAYMENT) {
    throw new AppError(
      'Payment gateway is not configured. Please contact store support.',
      503,
      'PAYMENT_GATEWAY_UNAVAILABLE'
    );
  }

  const mockOrderId = `order_mock_${crypto.randomBytes(6).toString('hex')}`;
  await Payment.create({
    orderId: order._id,
    gateway: 'mock',
    gatewayOrderId: mockOrderId,
    amount: order.totalAmount,
    currency: 'INR',
    status: 'created',
  });

  return {
    mode: 'mock' as const,
    keyId: 'rzp_test_mock_local',
    razorpayOrderId: mockOrderId,
    amount: amountPaise,
    currency: 'INR',
    orderNumber: order.orderNumber,
    prefill: {
      name: order.addressSnapshot.name,
      email: order.addressSnapshot.email,
      contact: order.addressSnapshot.phone,
    },
  };
}

export async function verifyPayment(
  userId: string,
  payload: {
    orderId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    isMock?: boolean;
  }
) {
  const order = await Order.findById(payload.orderId);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  if (String(order.customer) !== userId) {
    throw new AppError('Unauthorized.', 403, 'FORBIDDEN');
  }

  const payment = await Payment.findOne({
    orderId: order._id,
    gatewayOrderId: payload.razorpay_order_id,
  });
  if (!payment) {
    throw new AppError('Payment record not found for this order.', 404, 'PAYMENT_NOT_FOUND');
  }

  if (payment.status === 'captured' && order.paymentStatus === 'paid') {
    return { order, payment };
  }

  if (payment.gateway === 'mock') {
    if (env.IS_PRODUCTION || !env.ENABLE_MOCK_PAYMENT) {
      throw new AppError('Mock payments are disabled.', 403, 'MOCK_DISABLED');
    }
    if (payload.razorpay_signature !== 'mock_valid_signature') {
      throw new AppError('Invalid mock payment signature.', 400, 'INVALID_SIGNATURE');
    }
  } else {
    const body = `${payload.razorpay_order_id}|${payload.razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== payload.razorpay_signature) {
      payment.status = 'failed';
      payment.verificationDetails = { reason: 'Signature mismatch' };
      await payment.save();

      order.paymentStatus = 'failed';
      await order.save();
      throw new AppError('Payment signature verification failed.', 400, 'INVALID_SIGNATURE');
    }
  }

  payment.gatewayPaymentId = payload.razorpay_payment_id;
  payment.status = 'captured';
  payment.verificationDetails = {
    verifiedAt: new Date(),
    method: payment.gateway === 'mock' ? 'mock_dev' : 'razorpay_hmac_sha256',
  };
  await payment.save();

  order.paymentStatus = 'paid';
  if (order.orderStatus === 'Pending') {
    order.orderStatus = 'Confirmed';
    order.statusHistory.push({
      status: 'Confirmed',
      note: 'Payment verified and order confirmed',
      timestamp: new Date(),
    });
  }
  await order.save();

  await sendPaymentSuccessEmail(order);
  return { order, payment };
}

export async function recordPaymentFailure(userId: string, orderId: string, reason?: string) {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  if (String(order.customer) !== userId) throw new AppError('Unauthorized.', 403, 'FORBIDDEN');

  if (order.paymentStatus !== 'paid') {
    order.paymentStatus = 'failed';
    await order.save();
    await Payment.updateMany(
      { orderId: order._id, status: 'created' },
      { $set: { status: 'failed', verificationDetails: { reason: reason || 'Payment failed' } } }
    );
  }
  return order;
}

export async function handleRazorpayWebhook(
  rawBody: Buffer,
  signature: string | undefined,
  eventId: string | undefined
) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new AppError('Webhook secret not configured.', 500, 'WEBHOOK_NOT_CONFIGURED');
  }
  if (!signature) {
    throw new AppError('Missing Razorpay webhook signature.', 400, 'MISSING_SIGNATURE');
  }

  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (expected !== signature) {
    throw new AppError('Invalid webhook signature.', 400, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = JSON.parse(rawBody.toString('utf8')) as {
    event: string;
    payload?: {
      payment?: {
        entity?: {
          id: string;
          order_id: string;
          status: string;
        };
      };
      refund?: {
        entity?: {
          id: string;
          payment_id: string;
        };
      };
    };
  };

  const uniqueEventId = eventId || `${event.event}_${event.payload?.payment?.entity?.id || Date.now()}`;

  if (event.event === 'payment.captured' && event.payload?.payment?.entity) {
    const entity = event.payload.payment.entity;
    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
    if (!payment) return { ignored: true };
    if (payment.webhookEventIds.includes(uniqueEventId)) {
      return { idempotent: true };
    }

    payment.webhookEventIds.push(uniqueEventId);
    payment.gatewayPaymentId = entity.id;
    payment.status = 'captured';
    await payment.save();

    const order = await Order.findById(payment.orderId);
    if (order && order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
      if (order.orderStatus === 'Pending') {
        order.orderStatus = 'Confirmed';
        order.statusHistory.push({
          status: 'Confirmed',
          note: 'Confirmed via Razorpay webhook',
          timestamp: new Date(),
        });
      }
      await order.save();
      await sendPaymentSuccessEmail(order);
    }
  } else if (event.event === 'payment.failed' && event.payload?.payment?.entity) {
    const entity = event.payload.payment.entity;
    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
    if (!payment || payment.webhookEventIds.includes(uniqueEventId)) return { idempotent: true };

    payment.webhookEventIds.push(uniqueEventId);
    payment.status = 'failed';
    await payment.save();

    const order = await Order.findById(payment.orderId);
    if (order && order.paymentStatus !== 'paid') {
      order.paymentStatus = 'failed';
      await order.save();
    }
  } else if (event.event === 'refund.processed' && event.payload?.refund?.entity) {
    const entity = event.payload.refund.entity;
    const payment = await Payment.findOne({ gatewayPaymentId: entity.payment_id });
    if (!payment || payment.webhookEventIds.includes(uniqueEventId)) return { idempotent: true };

    payment.webhookEventIds.push(uniqueEventId);
    payment.status = 'refunded';
    await payment.save();

    const order = await Order.findById(payment.orderId);
    if (order) {
      order.paymentStatus = 'refunded';
      order.orderStatus = 'Refunded';
      order.statusHistory.push({
        status: 'Refunded',
        note: 'Refund processed via Razorpay webhook',
        timestamp: new Date(),
      });
      await order.save();
      await sendOrderStatusEmail(order);
    }
  }

  return { processed: true };
}
