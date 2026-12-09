import { z } from 'zod';
import { BOTTLE_SIZES } from '../utils/bottleSizes.js';

export const addToCartSchema = z.object({
  productId: z.string().min(1),
  bottleSize: z.enum(BOTTLE_SIZES),
  quantity: z.number().int().min(1).max(50).default(1),
});

export const updateCartItemSchema = z.object({
  bottleSize: z.enum(BOTTLE_SIZES).optional(),
  quantity: z.number().int().min(1).max(50).optional(),
});

export const applyCouponSchema = z.object({
  code: z.string().trim().min(2).max(40).toUpperCase(),
});
