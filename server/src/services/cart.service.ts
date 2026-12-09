import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { BottleSize, getBottleVolumeLitres } from '../utils/bottleSizes.js';
import { calculateOrderPricing } from './pricing.service.js';

export async function getCartSummary(userId: string) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  // Filter out any deleted/inactive products gracefully when viewing cart
  const validItems: Array<{
    _id: string;
    productId: string;
    bottleSize: BottleSize;
    quantity: number;
  }> = [];
  for (const item of cart.items) {
    const product = await Product.findById(item.product);
    if (product && product.isActive) {
      validItems.push({
        _id: String(item._id),
        productId: String(item.product),
        bottleSize: item.bottleSize,
        quantity: item.quantity,
      });
    }
  }

  if (validItems.length === 0) {
    return {
      items: [],
      subtotal: 0,
      deliveryFee: 0,
      discount: 0,
      taxAmount: 0,
      totalAmount: 0,
      couponCode: null,
      settings: (await calculateOrderPricing([])).settings,
    };
  }

  // Compute prices dynamically on server
  const pricing = await calculateOrderPricing(
    validItems.map((i) => ({
      productId: i.productId,
      bottleSize: i.bottleSize,
      quantity: i.quantity,
    })),
    cart.couponCode,
    false
  );

  return {
    items: pricing.items.map((priced, idx) => ({
      id: validItems[idx]._id,
      productId: String(priced.product._id),
      name: priced.product.name,
      slug: priced.product.slug,
      image: priced.product.images[0] || '',
      availableSizes: priced.product.availableSizes,
      bottleSize: priced.bottleSize,
      volumeLitres: priced.volumeLitres,
      quantity: priced.quantity,
      pricePerLitre: priced.pricePerLitre,
      unitPrice: priced.unitPrice,
      totalPrice: priced.totalPrice,
      stockLitres: priced.product.stockLitres,
    })),
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    discount: pricing.discount,
    taxAmount: pricing.taxAmount,
    totalAmount: pricing.totalAmount,
    couponCode: pricing.couponCode,
    couponMessage: pricing.couponMessage,
    settings: pricing.settings,
  };
}

export async function addCartItem(
  userId: string,
  data: { productId: string; bottleSize: BottleSize; quantity: number }
) {
  const product = await Product.findById(data.productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found or unavailable.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (!product.availableSizes.includes(data.bottleSize)) {
    throw new AppError('Selected bottle size is unavailable.', 400, 'SIZE_UNAVAILABLE');
  }

  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  const existing = cart.items.find(
    (i) => String(i.product) === data.productId && i.bottleSize === data.bottleSize
  );

  const newQty = (existing ? existing.quantity : 0) + data.quantity;
  const neededLitres = getBottleVolumeLitres(data.bottleSize) * newQty;

  if (product.stockLitres < neededLitres) {
    throw new AppError(
      `Only ${product.stockLitres.toFixed(2)} litres available in stock.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  if (existing) {
    existing.quantity = newQty;
  } else {
    cart.items.push({
      product: product._id,
      bottleSize: data.bottleSize,
      quantity: data.quantity,
    });
  }

  await cart.save();
  return getCartSummary(userId);
}

export async function updateCartItem(
  userId: string,
  itemId: string,
  data: { bottleSize?: BottleSize; quantity?: number }
) {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) throw new AppError('Cart not found.', 404, 'CART_NOT_FOUND');

  const item = cart.items.find((i) => String(i._id) === itemId);
  if (!item) throw new AppError('Cart item not found.', 404, 'ITEM_NOT_FOUND');

  const product = await Product.findById(item.product);
  if (!product || !product.isActive) {
    throw new AppError('Product is no longer available.', 400, 'PRODUCT_UNAVAILABLE');
  }

  const nextSize = data.bottleSize || item.bottleSize;
  const nextQty = data.quantity || item.quantity;

  if (!product.availableSizes.includes(nextSize)) {
    throw new AppError('Selected bottle size is unavailable.', 400, 'SIZE_UNAVAILABLE');
  }

  const neededLitres = getBottleVolumeLitres(nextSize) * nextQty;
  if (product.stockLitres < neededLitres) {
    throw new AppError(
      `Only ${product.stockLitres.toFixed(2)} litres available in stock.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  // If bottleSize changed and another line already has that product + size, merge them
  if (data.bottleSize && data.bottleSize !== item.bottleSize) {
    const duplicate = cart.items.find(
      (i) =>
        String(i._id) !== itemId &&
        String(i.product) === String(item.product) &&
        i.bottleSize === data.bottleSize
    );
    if (duplicate) {
      duplicate.quantity += nextQty;
      cart.items = cart.items.filter((i) => String(i._id) !== itemId);
      await cart.save();
      return getCartSummary(userId);
    }
  }

  item.bottleSize = nextSize;
  item.quantity = nextQty;
  await cart.save();
  return getCartSummary(userId);
}

export async function removeCartItem(userId: string, itemId: string) {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) throw new AppError('Cart not found.', 404, 'CART_NOT_FOUND');

  cart.items = cart.items.filter((i) => String(i._id) !== itemId);
  await cart.save();
  return getCartSummary(userId);
}

export async function applyCouponToCart(userId: string, code: string) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  if (cart.items.length === 0) {
    throw new AppError('Add items to your cart before applying a coupon.', 400, 'EMPTY_CART');
  }

  // Validate strictly
  await calculateOrderPricing(
    cart.items.map((i) => ({
      productId: String(i.product),
      bottleSize: i.bottleSize,
      quantity: i.quantity,
    })),
    code,
    true
  );

  cart.couponCode = code.toUpperCase();
  await cart.save();
  return getCartSummary(userId);
}

export async function removeCouponFromCart(userId: string) {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) return getCartSummary(userId);
  cart.couponCode = null;
  await cart.save();
  return getCartSummary(userId);
}
