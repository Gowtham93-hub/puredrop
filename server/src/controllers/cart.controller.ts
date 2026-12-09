import { Request, Response } from 'express';
import * as cartService from '../services/cart.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCart = asyncHandler(async (req: Request, res: Response) => {
  const cart = await cartService.getCartSummary(String(req.user!._id));
  res.json({ success: true, data: { cart } });
});

export const addCartItem = asyncHandler(async (req: Request, res: Response) => {
  const cart = await cartService.addCartItem(String(req.user!._id), req.body);
  res.status(201).json({ success: true, message: 'Added to cart.', data: { cart } });
});

export const updateCartItem = asyncHandler(async (req: Request, res: Response) => {
  const cart = await cartService.updateCartItem(String(req.user!._id), String(req.params.id), req.body);
  res.json({ success: true, message: 'Cart updated.', data: { cart } });
});

export const removeCartItem = asyncHandler(async (req: Request, res: Response) => {
  const cart = await cartService.removeCartItem(String(req.user!._id), String(req.params.id));
  res.json({ success: true, message: 'Item removed from cart.', data: { cart } });
});

export const applyCoupon = asyncHandler(async (req: Request, res: Response) => {
  const cart = await cartService.applyCouponToCart(String(req.user!._id), req.body.code);
  res.json({ success: true, message: 'Coupon applied.', data: { cart } });
});

export const removeCoupon = asyncHandler(async (req: Request, res: Response) => {
  const cart = await cartService.removeCouponFromCart(String(req.user!._id));
  res.json({ success: true, message: 'Coupon removed.', data: { cart } });
});
