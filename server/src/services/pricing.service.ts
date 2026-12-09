import { Coupon } from '../models/Coupon.js';
import { PriceHistory } from '../models/PriceHistory.js';
import { IProduct, Product } from '../models/Product.js';
import { IStoreSettings, StoreSettings } from '../models/StoreSettings.js';
import { AppError } from '../utils/AppError.js';
import { BottleSize, calculateBottlePrice, getBottleVolumeLitres } from '../utils/bottleSizes.js';

export async function getOrCreateStoreSettings(): Promise<IStoreSettings> {
  let settings = await StoreSettings.findOne({ singletonKey: 'default' });
  if (!settings) {
    settings = await StoreSettings.create({ singletonKey: 'default' });
  }
  return settings;
}

/**
 * Applies any scheduled price change whose effectiveAt timestamp has passed.
 */
export async function applyDueScheduledPrice(product: IProduct): Promise<IProduct> {
  if (
    product.scheduledPriceChange &&
    product.scheduledPriceChange.effectiveAt <= new Date()
  ) {
    const oldPrice = product.pricePerLitre;
    const newPrice = product.scheduledPriceChange.newPricePerLitre;
    const changedBy = product.scheduledPriceChange.scheduledBy;

    product.pricePerLitre = newPrice;
    product.scheduledPriceChange = null;
    await product.save();

    await PriceHistory.create({
      product: product._id,
      oldPricePerLitre: oldPrice,
      newPricePerLitre: newPrice,
      changedBy,
      reason: 'Scheduled price change applied',
      changedAt: new Date(),
    });
  }
  return product;
}

export interface PricedLineInput {
  productId: string;
  bottleSize: BottleSize;
  quantity: number;
}

export interface PricedLineOutput {
  product: IProduct;
  bottleSize: BottleSize;
  volumeLitres: number;
  quantity: number;
  pricePerLitre: number;
  unitPrice: number;
  totalPrice: number;
  totalLitres: number;
}

export interface CartPricingSummary {
  items: PricedLineOutput[];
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

export async function calculateOrderPricing(
  rawItems: PricedLineInput[],
  couponCode?: string | null,
  strictCoupon = false
): Promise<CartPricingSummary> {
  const settings = await getOrCreateStoreSettings();

  if (rawItems.length === 0) {
    return {
      items: [],
      subtotal: 0,
      deliveryFee: 0,
      discount: 0,
      taxAmount: 0,
      totalAmount: 0,
      couponCode: null,
      settings: {
        freeShippingThreshold: settings.freeShippingThreshold,
        deliveryCharge: settings.deliveryCharge,
        taxRatePercent: settings.taxRatePercent,
        codEnabled: settings.codEnabled,
      },
    };
  }

  const productIds = [...new Set(rawItems.map((i) => i.productId))];
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map<string, IProduct>();

  for (const prod of products) {
    await applyDueScheduledPrice(prod);
    productMap.set(String(prod._id), prod);
  }

  const pricedItems: PricedLineOutput[] = [];
  const requestedLitresByProduct = new Map<string, number>();

  for (const item of rawItems) {
    const product = productMap.get(item.productId);
    if (!product || !product.isActive) {
      throw new AppError('One or more products in your cart are unavailable.', 400, 'PRODUCT_UNAVAILABLE');
    }
    if (!product.availableSizes.includes(item.bottleSize)) {
      throw new AppError(
        `Size ${item.bottleSize} is not available for ${product.name}.`,
        400,
        'SIZE_UNAVAILABLE'
      );
    }

    const volumeLitres = getBottleVolumeLitres(item.bottleSize);
    const unitPrice = calculateBottlePrice(product.pricePerLitre, item.bottleSize);
    const totalPrice = Math.round(unitPrice * item.quantity * 100) / 100;
    const totalLitres = Math.round(volumeLitres * item.quantity * 1000) / 1000;

    const currentLitres = requestedLitresByProduct.get(String(product._id)) || 0;
    requestedLitresByProduct.set(String(product._id), currentLitres + totalLitres);

    pricedItems.push({
      product,
      bottleSize: item.bottleSize,
      volumeLitres,
      quantity: item.quantity,
      pricePerLitre: product.pricePerLitre,
      unitPrice,
      totalPrice,
      totalLitres,
    });
  }

  // Verify aggregate stock per product
  for (const [prodId, neededLitres] of requestedLitresByProduct.entries()) {
    const product = productMap.get(prodId)!;
    if (product.stockLitres < neededLitres) {
      throw new AppError(
        `Insufficient stock for ${product.name}. Available: ${product.stockLitres.toFixed(2)} L, requested: ${neededLitres.toFixed(2)} L.`,
        400,
        'INSUFFICIENT_STOCK'
      );
    }
  }

  const subtotal =
    Math.round(pricedItems.reduce((sum, i) => sum + i.totalPrice, 0) * 100) / 100;

  let discount = 0;
  let appliedCouponCode: string | null = null;
  let couponMessage: string | undefined;

  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
    const now = new Date();

    if (!coupon) {
      if (strictCoupon) throw new AppError('Invalid coupon code.', 400, 'INVALID_COUPON');
      couponMessage = 'Coupon is invalid or expired.';
    } else if (coupon.expiresAt && coupon.expiresAt < now) {
      if (strictCoupon) throw new AppError('This coupon has expired.', 400, 'COUPON_EXPIRED');
      couponMessage = 'Coupon has expired.';
    } else if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      if (strictCoupon) throw new AppError('Coupon usage limit reached.', 400, 'COUPON_LIMIT_REACHED');
      couponMessage = 'Coupon usage limit reached.';
    } else if (subtotal < coupon.minOrderAmount) {
      if (strictCoupon) {
        throw new AppError(
          `Minimum order amount of ₹${coupon.minOrderAmount} required for this coupon.`,
          400,
          'COUPON_MIN_AMOUNT'
        );
      }
      couponMessage = `Add ₹${(coupon.minOrderAmount - subtotal).toFixed(0)} more to use ${coupon.code}.`;
    } else {
      if (coupon.discountType === 'percentage') {
        discount = (subtotal * coupon.discountValue) / 100;
        if (coupon.maxDiscountAmount) {
          discount = Math.min(discount, coupon.maxDiscountAmount);
        }
      } else {
        discount = Math.min(coupon.discountValue, subtotal);
      }
      discount = Math.round(discount * 100) / 100;
      appliedCouponCode = coupon.code;
      couponMessage = `Coupon ${coupon.code} applied (-₹${discount.toFixed(2)})`;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const deliveryFee =
    discountedSubtotal >= settings.freeShippingThreshold ? 0 : settings.deliveryCharge;
  const taxAmount =
    Math.round(((discountedSubtotal * settings.taxRatePercent) / 100) * 100) / 100;
  const totalAmount =
    Math.round((discountedSubtotal + deliveryFee + taxAmount) * 100) / 100;

  return {
    items: pricedItems,
    subtotal,
    deliveryFee,
    discount,
    taxAmount,
    totalAmount,
    couponCode: appliedCouponCode,
    couponMessage,
    settings: {
      freeShippingThreshold: settings.freeShippingThreshold,
      deliveryCharge: settings.deliveryCharge,
      taxRatePercent: settings.taxRatePercent,
      codEnabled: settings.codEnabled,
    },
  };
}
