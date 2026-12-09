import { z } from 'zod';
import { BOTTLE_SIZES } from '../utils/bottleSizes.js';

const phoneRegex = /^[6-9]\d{9}$/;

export const createOrderSchema = z.object({
  address: z.object({
    name: z.string().trim().min(2).max(100),
    phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
    email: z.string().trim().email('Invalid email address'),
    houseAddress: z.string().trim().min(2).max(200),
    street: z.string().trim().min(2).max(200),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    pinCode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
    deliveryInstructions: z.string().trim().max(300).optional().default(''),
  }),
  paymentMethod: z.enum(['razorpay', 'cod']),
  couponCode: z.string().trim().toUpperCase().optional().nullable(),
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
  // Optional direct items for "Buy Now" flow, otherwise uses user's cart
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        bottleSize: z.enum(BOTTLE_SIZES),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .optional(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3).max(300).optional().default('Cancelled by customer'),
});
