import { Request, Response } from 'express';
import * as productService from '../services/product.service.js';
import { getOrCreateStoreSettings } from '../services/pricing.service.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.listProducts({
    search: req.query.search as string | undefined,
    category: req.query.category as string | undefined,
    minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
    maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
    sort: req.query.sort as string | undefined,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 12,
    includeInactive: false,
  });

  res.json({ success: true, data: result });
});

export const getProductBySlug = asyncHandler(async (req: Request, res: Response) => {
  const data = await productService.getProductBySlug(String(req.params.slug));
  res.json({ success: true, data });
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({ success: true, message: 'Product created.', data: { product } });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.updateProduct(String(req.params.id), req.body);
  res.json({ success: true, message: 'Product updated.', data: { product } });
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.deleteOrDeactivateProduct(String(req.params.id));
  res.json({ success: true, message: 'Product deactivated.', data: { product } });
});

export const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError('Please select an image file to upload.', 400, 'NO_FILE');
  }
  const url = await productService.uploadProductImage(req.file.buffer, req.file.mimetype);
  res.status(201).json({ success: true, data: { url } });
});

export const createReview = asyncHandler(async (req: Request, res: Response) => {
  const reviews = await productService.addProductReview(
    String(req.params.id),
    String(req.user!._id),
    req.user!.name,
    req.body
  );
  res.status(201).json({ success: true, message: 'Review submitted.', data: { reviews } });
});

export const getPublicStoreSettings = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await getOrCreateStoreSettings();
  res.json({
    success: true,
    data: {
      settings: {
        storeName: settings.storeName,
        tagline: settings.tagline,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        storeAddress: settings.storeAddress,
        openingHours: settings.openingHours,
        deliveryCharge: settings.deliveryCharge,
        freeShippingThreshold: settings.freeShippingThreshold,
        codEnabled: settings.codEnabled,
        taxRatePercent: settings.taxRatePercent,
        currency: settings.currency,
        announcementText: settings.announcementText,
      },
    },
  });
});
