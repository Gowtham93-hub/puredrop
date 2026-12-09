import { z } from 'zod';

export const createPaymentOrderSchema = z.object({
  orderId: z.string().min(1),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  isMock: z.boolean().optional(),
});

export const mockPaymentFailSchema = z.object({
  orderId: z.string().min(1),
  reason: z.string().optional(),
});
