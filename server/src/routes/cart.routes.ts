import { Router } from 'express';
import * as cartController from '../controllers/cart.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  addToCartSchema,
  applyCouponSchema,
  updateCartItemSchema,
} from '../validators/cart.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', cartController.getCart);
router.post('/items', validate({ body: addToCartSchema }), cartController.addCartItem);
router.put('/items/:id', validate({ body: updateCartItemSchema }), cartController.updateCartItem);
router.delete('/items/:id', cartController.removeCartItem);
router.post('/coupon', validate({ body: applyCouponSchema }), cartController.applyCoupon);
router.delete('/coupon', cartController.removeCoupon);

export default router;
