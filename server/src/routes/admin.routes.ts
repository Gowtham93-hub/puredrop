import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adjustInventorySchema,
  createCouponSchema,
  restrictCustomerSchema,
  updateOrderStatusSchema,
  updatePriceSchema,
  updateSettingsSchema,
} from '../validators/admin.validator.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/dashboard', adminController.getDashboard);

router.get('/products', adminController.listAdminProducts);
router.patch(
  '/products/:id/price',
  validate({ body: updatePriceSchema }),
  adminController.updatePrice
);
router.get('/price-history', adminController.getPriceHistory);

router.post(
  '/products/:id/inventory',
  validate({ body: adjustInventorySchema }),
  adminController.adjustInventory
);
router.get('/inventory/transactions', adminController.getInventoryTransactions);

router.get('/orders', adminController.listAdminOrders);
router.patch(
  '/orders/:id/status',
  validate({ body: updateOrderStatusSchema }),
  adminController.updateOrderStatus
);

router.get('/customers', adminController.listCustomers);
router.get('/customers/:id', adminController.getCustomerDetails);
router.patch(
  '/customers/:id/restrict',
  validate({ body: restrictCustomerSchema }),
  adminController.restrictCustomer
);

router.get('/reports', adminController.getReports);
router.get('/reports/export-csv', adminController.exportOrdersCsv);

router.get('/settings', adminController.getSettings);
router.put('/settings', validate({ body: updateSettingsSchema }), adminController.updateSettings);

router.get('/coupons', adminController.listCoupons);
router.post('/coupons', validate({ body: createCouponSchema }), adminController.createCoupon);
router.patch('/coupons/:id', adminController.toggleCoupon);

export default router;
