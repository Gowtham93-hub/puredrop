export const BOTTLE_SIZES = ['250 ml', '500 ml', '1 litre', '2 litres', '5 litres'] as const;
export type BottleSize = (typeof BOTTLE_SIZES)[number];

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

export interface Address {
  _id: string;
  label: string;
  name: string;
  phone: string;
  houseAddress: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  isRestricted: boolean;
  addresses: Address[];
  createdAt: string;
}

export interface BottlePrice {
  size: BottleSize;
  volumeLitres: number;
  price: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: 'groundnut' | 'coconut' | 'castor' | 'sesame' | 'other';
  pricePerLitre: number;
  availableSizes: BottleSize[];
  bottlePrices: BottlePrice[];
  stockLitres: number;
  lowStockThresholdLitres: number;
  inStock: boolean;
  images: string[];
  extractionMethod: string;
  storageInstructions: string;
  deliveryInfo: string;
  popularityScore: number;
  averageRating: number;
  reviewCount: number;
  isActive: boolean;
  scheduledPriceChange?: {
    newPricePerLitre: number;
    effectiveAt: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  _id: string;
  product: string;
  user: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  availableSizes: BottleSize[];
  bottleSize: BottleSize;
  volumeLitres: number;
  quantity: number;
  pricePerLitre: number;
  unitPrice: number;
  totalPrice: number;
  stockLitres: number;
}

export interface StoreSettings {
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
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  taxAmount: number;
  totalAmount: number;
  couponCode: string | null;
  couponMessage?: string;
  settings: {
    freeShippingThreshold: number;
    deliveryCharge: number;
    taxRatePercent: number;
    codEnabled: boolean;
  };
}

export interface OrderItem {
  product: string;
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

export interface Order {
  _id: string;
  orderNumber: string;
  customer: string;
  addressSnapshot: {
    name: string;
    phone: string;
    email: string;
    houseAddress: string;
    street: string;
    city: string;
    state: string;
    pinCode: string;
    deliveryInstructions?: string;
  };
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  taxAmount: number;
  couponCode?: string | null;
  totalAmount: number;
  paymentMethod: 'razorpay' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refund_initiated' | 'refunded';
  orderStatus: OrderStatus;
  statusHistory: Array<{
    status: OrderStatus;
    note?: string;
    timestamp: string;
  }>;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}
