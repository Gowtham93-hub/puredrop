import mongoose, { Document, Schema } from 'mongoose';
import { BOTTLE_SIZES, BottleSize } from '../utils/bottleSizes.js';

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Refund Initiated',
  'Refunded',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refund_initiated' | 'refunded';
export type PaymentMethod = 'razorpay' | 'cod';

export interface IOrderAddressSnapshot {
  name: string;
  phone: string;
  email: string;
  houseAddress: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  deliveryInstructions?: string;
}

export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  productNameSnapshot: string;
  productSlugSnapshot: string;
  productImageSnapshot?: string;
  bottleSize: BottleSize;
  volumeLitres: number;
  quantity: number;
  pricePerLitreSnapshot: number;
  unitPriceSnapshot: number;
  totalPrice: number;
}

export interface IOrderStatusHistory {
  status: OrderStatus;
  note?: string;
  updatedBy?: mongoose.Types.ObjectId;
  timestamp: Date;
}

export interface IOrder extends Document {
  orderNumber: string;
  customer: mongoose.Types.ObjectId;
  addressSnapshot: IOrderAddressSnapshot;
  items: IOrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  taxAmount: number;
  couponCode?: string | null;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  statusHistory: IOrderStatusHistory[];
  cancellationReason?: string;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productNameSnapshot: { type: String, required: true },
    productSlugSnapshot: { type: String, required: true },
    productImageSnapshot: { type: String },
    bottleSize: { type: String, enum: [...BOTTLE_SIZES], required: true },
    volumeLitres: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    pricePerLitreSnapshot: { type: Number, required: true },
    unitPriceSnapshot: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    addressSnapshot: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, required: true },
      houseAddress: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pinCode: { type: String, required: true },
      deliveryInstructions: { type: String, default: '' },
    },
    items: { type: [OrderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, min: 0, default: 0 },
    taxAmount: { type: Number, required: true, min: 0, default: 0 },
    couponCode: { type: String, default: null },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ['razorpay', 'cod'], required: true },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refund_initiated', 'refunded'],
      default: 'pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: [...ORDER_STATUSES],
      default: 'Pending',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, enum: [...ORDER_STATUSES], required: true },
        note: { type: String },
        updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    cancellationReason: { type: String },
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
