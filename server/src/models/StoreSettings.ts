import mongoose, { Document, Schema } from 'mongoose';

export interface IStoreSettings extends Document {
  singletonKey: string;
  storeName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  storeAddress: string;
  openingHours: string;
  deliveryCharge: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  taxRatePercent: number;
  currency: string;
  announcementText: string;
  updatedAt: Date;
}

const StoreSettingsSchema = new Schema<IStoreSettings>(
  {
    singletonKey: { type: String, default: 'default', unique: true },
    storeName: { type: String, default: 'PUREDROP' },
    tagline: { type: String, default: 'Pure Oils. Traditional Roots. Healthy Living.' },
    contactEmail: { type: String, default: 'care@puredrop.in' },
    contactPhone: { type: String, default: '+91 98765 43210' },
    storeAddress: {
      type: String,
      default: '42 Chekku Mill Road, Pollachi, Coimbatore District, Tamil Nadu 642001',
    },
    openingHours: { type: String, default: 'Monday – Saturday: 8:30 AM – 7:30 PM' },
    deliveryCharge: { type: Number, default: 60, min: 0 },
    freeShippingThreshold: { type: Number, default: 999, min: 0 },
    codEnabled: { type: Boolean, default: true },
    taxRatePercent: { type: Number, default: 5, min: 0, max: 28 },
    currency: { type: String, default: 'INR' },
    announcementText: {
      type: String,
      default: 'Freshly cold-pressed in small batches • Free delivery on orders above ₹999 • Use code PURE10 for 10% off',
    },
  },
  { timestamps: true }
);

export const StoreSettings = mongoose.model<IStoreSettings>('StoreSettings', StoreSettingsSchema);
