import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cancelOrderSchema, createOrderSchema } from '../validators/order.validator.js';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createOrderSchema }), orderController.createOrder);
router.get('/my-orders', orderController.getMyOrders);
router.get('/:id', orderController.getOrderById);
router.patch('/:id/cancel', validate({ body: cancelOrderSchema }), orderController.cancelOrder);

export default router;
