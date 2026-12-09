import mongoose, { Document, Schema } from 'mongoose';

export interface IInventoryTransaction extends Document {
  product: mongoose.Types.ObjectId;
  type: 'restock' | 'order_deduction' | 'order_restore' | 'manual_adjustment';
  litresDelta: number;
  balanceAfterLitres: number;
  referenceOrderId?: mongoose.Types.ObjectId;
  note?: string;
  performedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const InventoryTransactionSchema = new Schema<IInventoryTransaction>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: {
      type: String,
      enum: ['restock', 'order_deduction', 'order_restore', 'manual_adjustment'],
      required: true,
    },
    litresDelta: { type: Number, required: true },
    balanceAfterLitres: { type: Number, required: true, min: 0 },
    referenceOrderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    note: { type: String, trim: true },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const InventoryTransaction = mongoose.model<IInventoryTransaction>(
  'InventoryTransaction',
  InventoryTransactionSchema
);
