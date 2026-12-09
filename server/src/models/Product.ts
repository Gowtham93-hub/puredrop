import mongoose, { Document, Schema } from 'mongoose';
import { BOTTLE_SIZES, BottleSize } from '../utils/bottleSizes.js';

export interface IScheduledPriceChange {
  newPricePerLitre: number;
  effectiveAt: Date;
  scheduledBy: mongoose.Types.ObjectId;
}

export interface IProduct extends Document {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: 'groundnut' | 'coconut' | 'castor' | 'sesame' | 'other';
  pricePerLitre: number;
  availableSizes: BottleSize[];
  stockLitres: number;
  lowStockThresholdLitres: number;
  images: string[];
  extractionMethod: string;
  storageInstructions: string;
  deliveryInfo: string;
  popularityScore: number;
  averageRating: number;
  reviewCount: number;
  isActive: boolean;
  scheduledPriceChange?: IScheduledPriceChange | null;
  createdAt: Date;
  updatedAt: Date;
}

const ScheduledPriceChangeSchema = new Schema<IScheduledPriceChange>(
  {
    newPricePerLitre: { type: Number, required: true, min: 1 },
    effectiveAt: { type: Date, required: true },
    scheduledBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 240 },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['groundnut', 'coconut', 'castor', 'sesame', 'other'],
      required: true,
      index: true,
    },
    pricePerLitre: { type: Number, required: true, min: 1 },
    availableSizes: {
      type: [String],
      enum: [...BOTTLE_SIZES],
      default: [...BOTTLE_SIZES],
    },
    stockLitres: { type: Number, required: true, min: 0, default: 0 },
    lowStockThresholdLitres: { type: Number, default: 25, min: 0 },
    images: { type: [String], default: [] },
    extractionMethod: {
      type: String,
      default: 'Traditional wooden chekku / slow-pressed extraction without chemical solvents.',
    },
    storageInstructions: {
      type: String,
      default: 'Store in a cool, dry place away from direct sunlight. Keep the cap tightly closed after use.',
    },
    deliveryInfo: {
      type: String,
      default: 'Freshly packed at our mill and dispatched within 24–48 hours. Leak-proof food-grade packaging.',
    },
    popularityScore: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
    scheduledPriceChange: { type: ScheduledPriceChangeSchema, default: null },
  },
  { timestamps: true }
);

ProductSchema.index({ name: 'text', shortDescription: 'text', description: 'text' });

export const Product = mongoose.model<IProduct>('Product', ProductSchema);
