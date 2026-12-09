import { Request, Response } from 'express';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../middleware/auth.js';
import * as authService from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.registerUser(req.body);
  const token = signAuthToken(user);
  setAuthCookie(res, token);
  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: { user: authService.sanitizeUser(user) },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.loginUser(req.body.email, req.body.password);
  const token = signAuthToken(user);
  setAuthCookie(res, token);
  res.json({
    success: true,
    message: 'Logged in successfully.',
    data: { user: authService.sanitizeUser(user) },
  });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  res.json({
    success: true,
    data: { user: req.user ? authService.sanitizeUser(req.user) : null },
  });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.requestPasswordReset(req.body.email);
  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.json({
    success: true,
    message: 'Password reset successful. You can now log in.',
  });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.updateProfile(String(req.user!._id), req.body);
  res.json({
    success: true,
    message: 'Profile updated.',
    data: { user: authService.sanitizeUser(user) },
  });
});

export const addAddress = asyncHandler(async (req: Request, res: Response) => {
  const addresses = await authService.addAddress(String(req.user!._id), req.body);
  res.status(201).json({ success: true, data: { addresses } });
});

export const updateAddress = asyncHandler(async (req: Request, res: Response) => {
  const addresses = await authService.updateAddress(
    String(req.user!._id),
    String(req.params.addressId),
    req.body
  );
  res.json({ success: true, data: { addresses } });
});

export const deleteAddress = asyncHandler(async (req: Request, res: Response) => {
  const addresses = await authService.deleteAddress(
    String(req.user!._id),
    String(req.params.addressId)
  );
  res.json({ success: true, data: { addresses } });
});
