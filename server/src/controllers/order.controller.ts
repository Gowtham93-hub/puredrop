import { Request, Response } from 'express';
import * as orderService from '../services/order.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.createOrder(String(req.user!._id), req.body);
  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    data: { order },
  });
});

export const getMyOrders = asyncHandler(async (req: Request, res: Response) => {
  const orders = await orderService.getCustomerOrders(String(req.user!._id));
  res.json({ success: true, data: { orders } });
});

export const getOrderById = asyncHandler(async (req: Request, res: Response) => {
  const isAdmin = req.user!.role === 'admin';
  const data = await orderService.getOrderById(String(req.params.id), String(req.user!._id), isAdmin);
  res.json({ success: true, data });
});

export const cancelOrder = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.cancelCustomerOrder(
    String(req.params.id),
    String(req.user!._id),
    req.body.reason
  );
  res.json({
    success: true,
    message: 'Order cancelled.',
    data: { order },
  });
});
