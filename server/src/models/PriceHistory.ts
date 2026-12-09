import mongoose, { Document, Schema } from 'mongoose';

export interface IPriceHistory extends Document {
  product: mongoose.Types.ObjectId;
  oldPricePerLitre: number;
  newPricePerLitre: number;
  changedBy: mongoose.Types.ObjectId;
  reason?: string;
  changedAt: Date;
}

const PriceHistorySchema = new Schema<IPriceHistory>({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  oldPricePerLitre: { type: Number, required: true },
  newPricePerLitre: { type: Number, required: true },
  changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, trim: true, default: 'Admin price update' },
  changedAt: { type: Date, default: Date.now, index: true },
});

export const PriceHistory = mongoose.model<IPriceHistory>('PriceHistory', PriceHistorySchema);
