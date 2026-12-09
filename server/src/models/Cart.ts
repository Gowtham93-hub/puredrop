import mongoose, { Document, Schema } from 'mongoose';
import { BOTTLE_SIZES, BottleSize } from '../utils/bottleSizes.js';

export interface ICartItem {
  _id?: mongoose.Types.ObjectId;
  product: mongoose.Types.ObjectId;
  bottleSize: BottleSize;
  quantity: number;
}

export interface ICart extends Document {
  user: mongoose.Types.ObjectId;
  items: ICartItem[];
  couponCode?: string | null;
  updatedAt: Date;
}

const CartItemSchema = new Schema<ICartItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    bottleSize: { type: String, enum: [...BOTTLE_SIZES], required: true },
    quantity: { type: Number, required: true, min: 1, max: 50 },
  },
  { _id: true }
);

const CartSchema = new Schema<ICart>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    items: { type: [CartItemSchema], default: [] },
    couponCode: { type: String, default: null, uppercase: true, trim: true },
  },
  { timestamps: true }
);

export const Cart = mongoose.model<ICart>('Cart', CartSchema);
