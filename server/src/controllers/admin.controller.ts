import { Request, Response } from 'express';
import * as adminService from '../services/admin.service.js';
import { getOrCreateStoreSettings } from '../services/pricing.service.js';
import * as productService from '../services/product.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const data = await adminService.getDashboardOverview();
  res.json({ success: true, data });
});

export const listAdminProducts = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.listProducts({
    search: req.query.search as string | undefined,
    category: req.query.category as string | undefined,
    sort: (req.query.sort as string) || 'newest',
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 50,
    includeInactive: true,
  });
  res.json({ success: true, data: result });
});

export const updatePrice = asyncHandler(async (req: Request, res: Response) => {
  const product = await adminService.updateProductPrice(
    String(req.params.id),
    String(req.user!._id),
    req.body
  );
  res.json({
    success: true,
    message: req.body.effectiveAt
      ? 'Price change scheduled.'
      : 'Product price updated.',
    data: { product },
  });
});

export const getPriceHistory = asyncHandler(async (req: Request, res: Response) => {
  const history = await adminService.getProductPriceHistory(
    req.query.productId as string | undefined
  );
  res.json({ success: true, data: { history } });
});

export const adjustInventory = asyncHandler(async (req: Request, res: Response) => {
  const result = await adminService.adjustProductInventory(
    String(req.params.id),
    String(req.user!._id),
    req.body
  );
  res.json({ success: true, message: 'Inventory updated.', data: result });
});

export const getInventoryTransactions = asyncHandler(async (req: Request, res: Response) => {
  const transactions = await adminService.getInventoryTransactions(
    req.query.productId as string | undefined
  );
  res.json({ success: true, data: { transactions } });
});

export const listAdminOrders = asyncHandler(async (req: Request, res: Response) => {
  const result = await adminService.listAdminOrders({
    status: req.query.status as string | undefined,
    search: req.query.search as string | undefined,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 20,
  });
  res.json({ success: true, data: result });
});

export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const order = await adminService.updateAdminOrderStatus(
    String(req.params.id),
    String(req.user!._id),
    req.body
  );
  res.json({ success: true, message: 'Order status updated.', data: { order } });
});

export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const customers = await adminService.listCustomers(req.query.search as string | undefined);
  res.json({ success: true, data: { customers } });
});

export const getCustomerDetails = asyncHandler(async (req: Request, res: Response) => {
  const data = await adminService.getCustomerDetails(String(req.params.id));
  res.json({ success: true, data });
});

export const restrictCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await adminService.setCustomerRestriction(
    String(req.params.id),
    req.body.isRestricted
  );
  res.json({
    success: true,
    message: req.body.isRestricted ? 'Customer account restricted.' : 'Customer account restored.',
    data: { customer },
  });
});

export const getReports = asyncHandler(async (_req: Request, res: Response) => {
  const reports = await adminService.getAdminReports();
  res.json({ success: true, data: reports });
});

export const exportOrdersCsv = asyncHandler(async (_req: Request, res: Response) => {
  const csv = await adminService.generateOrdersCsv();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="puredrop-orders-report.csv"');
  res.send(csv);
});

export const getSettings = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await getOrCreateStoreSettings();
  res.json({ success: true, data: { settings } });
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const settings = await adminService.updateStoreSettings(req.body);
  res.json({ success: true, message: 'Store settings saved.', data: { settings } });
});

export const listCoupons = asyncHandler(async (_req: Request, res: Response) => {
  const coupons = await adminService.listCoupons();
  res.json({ success: true, data: { coupons } });
});

export const createCoupon = asyncHandler(async (req: Request, res: Response) => {
  const coupon = await adminService.createCoupon(req.body);
  res.status(201).json({ success: true, message: 'Coupon created.', data: { coupon } });
});

export const toggleCoupon = asyncHandler(async (req: Request, res: Response) => {
  const coupon = await adminService.toggleCoupon(String(req.params.id), Boolean(req.body.isActive));
  res.json({ success: true, data: { coupon } });
});
