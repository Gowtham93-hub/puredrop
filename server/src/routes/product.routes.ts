import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createProductSchema,
  createReviewSchema,
  updateProductSchema,
} from '../validators/product.validator.js';

const router = Router();

router.get('/settings', productController.getPublicStoreSettings);
router.get('/', productController.listProducts);
router.get('/:slug', productController.getProductBySlug);

router.post(
  '/:id/reviews',
  authenticate,
  validate({ body: createReviewSchema }),
  productController.createReview
);

// Admin product routes
router.post(
  '/upload-image',
  authenticate,
  requireAdmin,
  uploadImage.single('image'),
  productController.uploadImage
);
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate({ body: createProductSchema }),
  productController.createProduct
);
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validate({ body: updateProductSchema }),
  productController.updateProduct
);
router.delete('/:id', authenticate, requireAdmin, productController.deleteProduct);

export default router;
