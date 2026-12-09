import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/auth.js';
import { paymentLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  createPaymentOrderSchema,
  mockPaymentFailSchema,
  verifyPaymentSchema,
} from '../validators/payment.validator.js';

const router = Router();

// Note: /webhook is mounted directly in app.ts with express.raw() before express.json()

router.post(
  '/create-order',
  authenticate,
  paymentLimiter,
  validate({ body: createPaymentOrderSchema }),
  paymentController.createPaymentOrder
);

router.post(
  '/verify',
  authenticate,
  paymentLimiter,
  validate({ body: verifyPaymentSchema }),
  paymentController.verifyPayment
);

router.post(
  '/fail',
  authenticate,
  paymentLimiter,
  validate({ body: mockPaymentFailSchema }),
  paymentController.recordPaymentFailure
);

export default router;
