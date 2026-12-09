import { z } from 'zod';
import { BOTTLE_SIZES } from '../utils/bottleSizes.js';

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).optional(),
  shortDescription: z.string().trim().min(5).max(240),
  description: z.string().trim().min(10),
  category: z.enum(['groundnut', 'coconut', 'castor', 'sesame', 'other']),
  pricePerLitre: z.number().positive('Price per litre must be positive'),
  availableSizes: z.array(z.enum(BOTTLE_SIZES)).min(1).default([...BOTTLE_SIZES]),
  stockLitres: z.number().min(0).default(0),
  lowStockThresholdLitres: z.number().min(0).default(25),
  images: z.array(z.string().min(1)).default([]),
  extractionMethod: z.string().trim().optional(),
  storageInstructions: z.string().trim().optional(),
  deliveryInfo: z.string().trim().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateProductSchema = createProductSchema.partial();

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(120),
  comment: z.string().trim().min(5).max(1000),
});
