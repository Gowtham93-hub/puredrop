import { Request, Response } from 'express';
import * as paymentService from '../services/payment.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createPaymentOrder = asyncHandler(async (req: Request, res: Response) => {
  const paymentOrder = await paymentService.createPaymentOrder(
    req.body.orderId,
    String(req.user!._id)
  );
  res.json({ success: true, data: paymentOrder });
});

export const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  const result = await paymentService.verifyPayment(String(req.user!._id), req.body);
  res.json({
    success: true,
    message: 'Payment verified successfully.',
    data: result,
  });
});

export const recordPaymentFailure = asyncHandler(async (req: Request, res: Response) => {
  const order = await paymentService.recordPaymentFailure(
    String(req.user!._id),
    req.body.orderId,
    req.body.reason
  );
  res.json({ success: true, data: { order } });
});

export const handleWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  const eventId = req.headers['x-razorpay-event-id'] as string | undefined;
  const rawBody = req.body as Buffer;

  const result = await paymentService.handleRazorpayWebhook(rawBody, signature, eventId);
  res.json({ success: true, data: result });
});
