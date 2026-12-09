import { FilterQuery } from 'mongoose';
import { cloudinaryClient } from '../config/cloudinary.js';
import { Order } from '../models/Order.js';
import { IProduct, Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { AppError } from '../utils/AppError.js';
import { calculateAllBottlePrices } from '../utils/bottleSizes.js';
import { applyDueScheduledPrice } from './pricing.service.js';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function formatProductResponse(product: IProduct) {
  return {
    id: String(product._id),
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription,
    description: product.description,
    category: product.category,
    pricePerLitre: product.pricePerLitre,
    availableSizes: product.availableSizes,
    bottlePrices: calculateAllBottlePrices(product.pricePerLitre, product.availableSizes),
    stockLitres: product.stockLitres,
    lowStockThresholdLitres: product.lowStockThresholdLitres,
    inStock: product.stockLitres >= 0.25,
    images: product.images,
    extractionMethod: product.extractionMethod,
    storageInstructions: product.storageInstructions,
    deliveryInfo: product.deliveryInfo,
    popularityScore: product.popularityScore,
    averageRating: product.averageRating,
    reviewCount: product.reviewCount,
    isActive: product.isActive,
    scheduledPriceChange: product.scheduledPriceChange,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export async function listProducts(query: {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  page?: number;
  limit?: number;
  includeInactive?: boolean;
}) {
  const filter: FilterQuery<IProduct> = {};
  if (!query.includeInactive) {
    filter.isActive = true;
  }

  if (query.category && query.category !== 'all') {
    filter.category = query.category;
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.pricePerLitre = {};
    if (query.minPrice !== undefined) filter.pricePerLitre.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.pricePerLitre.$lte = query.maxPrice;
  }

  if (query.search && query.search.trim()) {
    const regex = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { shortDescription: regex }, { description: regex }];
  }

  let sortOption: Record<string, 1 | -1> = { popularityScore: -1, createdAt: -1 };
  switch (query.sort) {
    case 'price_asc':
      sortOption = { pricePerLitre: 1 };
      break;
    case 'price_desc':
      sortOption = { pricePerLitre: -1 };
      break;
    case 'newest':
      sortOption = { createdAt: -1 };
      break;
    case 'popularity':
    default:
      sortOption = { popularityScore: -1, createdAt: 1 };
      break;
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortOption).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  const updated = await Promise.all(products.map((p) => applyDueScheduledPrice(p)));

  return {
    products: updated.map(formatProductResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getProductBySlug(slug: string) {
  const product = await Product.findOne({ slug: slug.toLowerCase(), isActive: true });
  if (!product) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  await applyDueScheduledPrice(product);

  const [reviews, related] = await Promise.all([
    Review.find({ product: product._id }).sort({ createdAt: -1 }).limit(30),
    Product.find({ _id: { $ne: product._id }, isActive: true })
      .sort({ popularityScore: -1 })
      .limit(3),
  ]);

  return {
    product: formatProductResponse(product),
    reviews,
    relatedProducts: related.map(formatProductResponse),
  };
}

export async function createProduct(data: Record<string, unknown>) {
  const slug = data.slug ? toSlug(String(data.slug)) : toSlug(String(data.name));
  const product = await Product.create({
    ...data,
    slug,
  });
  return formatProductResponse(product);
}

export async function updateProduct(id: string, data: Record<string, unknown>) {
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  // Price updates should go through the dedicated price update endpoint to log PriceHistory,
  // unless passed directly here without changing pricePerLitre
  Object.assign(product, data);
  await product.save();
  return formatProductResponse(product);
}

export async function deleteOrDeactivateProduct(id: string) {
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  product.isActive = false;
  await product.save();
  return formatProductResponse(product);
}

export async function uploadProductImage(fileBuffer: Buffer, mimetype: string): Promise<string> {
  const client = cloudinaryClient;
  if (client) {
    return new Promise((resolve, reject) => {
      const stream = client.uploader.upload_stream(
        { folder: 'puredrop/products', resource_type: 'image' },
        (error, result) => {
          if (error || !result) {
            return reject(new AppError('Image upload failed.', 500, 'UPLOAD_FAILED'));
          }
          resolve(result.secure_url);
        }
      );
      stream.end(fileBuffer);
    });
  }

  // Fallback for local dev without Cloudinary credentials: base64 data URI
  const base64 = fileBuffer.toString('base64');
  return `data:${mimetype};base64,${base64}`;
}

export async function addProductReview(
  productId: string,
  userId: string,
  userName: string,
  data: { rating: number; title: string; comment: string }
) {
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  const hasPurchased = await Order.exists({
    customer: userId,
    'items.product': product._id,
    orderStatus: { $in: ['Delivered', 'Confirmed', 'Shipped', 'Out for Delivery'] },
  });

  const existing = await Review.findOne({ product: product._id, user: userId });
  if (existing) {
    existing.rating = data.rating;
    existing.title = data.title;
    existing.comment = data.comment;
    existing.isVerifiedPurchase = Boolean(hasPurchased);
    await existing.save();
  } else {
    await Review.create({
      product: product._id,
      user: userId,
      userName,
      rating: data.rating,
      title: data.title,
      comment: data.comment,
      isVerifiedPurchase: Boolean(hasPurchased),
    });
  }

  const allReviews = await Review.find({ product: product._id });
  const count = allReviews.length;
  const avg = count > 0 ? allReviews.reduce((s, r) => s + r.rating, 0) / count : 0;

  product.reviewCount = count;
  product.averageRating = Math.round(avg * 10) / 10;
  await product.save();

  return allReviews;
}
