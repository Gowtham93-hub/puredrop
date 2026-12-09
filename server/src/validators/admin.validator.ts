import { z } from 'zod';
import { ORDER_STATUSES } from '../models/Order.js';

export const updatePriceSchema = z.object({
  pricePerLitre: z.number().positive('Price per litre must be positive'),
  reason: z.string().trim().max(200).optional(),
  effectiveAt: z.string().datetime().optional().nullable(),
});

export const adjustInventorySchema = z.object({
  type: z.enum(['restock', 'manual_adjustment']),
  litresDelta: z.number().refine((v) => v !== 0, 'Delta cannot be zero'),
  note: z.string().trim().min(2).max(240),
});

export const updateOrderStatusSchema = z.object({
  orderStatus: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional(),
});

export const updateSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(100).optional(),
  tagline: z.string().trim().min(2).max(200).optional(),
  contactEmail: z.string().trim().email().optional(),
  contactPhone: z.string().trim().min(6).max(30).optional(),
  storeAddress: z.string().trim().min(5).max(300).optional(),
  openingHours: z.string().trim().min(3).max(120).optional(),
  deliveryCharge: z.number().min(0).optional(),
  freeShippingThreshold: z.number().min(0).optional(),
  codEnabled: z.boolean().optional(),
  taxRatePercent: z.number().min(0).max(28).optional(),
  currency: z.string().trim().min(3).max(5).optional(),
  announcementText: z.string().trim().max(300).optional(),
});

export const restrictCustomerSchema = z.object({
  isRestricted: z.boolean(),
});

export const createCouponSchema = z.object({
  code: z.string().trim().min(2).max(40).toUpperCase(),
  discountType: z.enum(['percentage', 'flat']),
  discountValue: z.number().positive(),
  minOrderAmount: z.number().min(0).default(0),
  maxDiscountAmount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  expiresAt: z.string().datetime().optional(),
  isActive: z.boolean().default(true),
});
