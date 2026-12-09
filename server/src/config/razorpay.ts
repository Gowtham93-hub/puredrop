import Razorpay from 'razorpay';
import { env } from './env.js';

const isConfigured = Boolean(
  env.RAZORPAY_KEY_ID &&
    env.RAZORPAY_KEY_SECRET &&
    !env.RAZORPAY_KEY_ID.includes('your_key_id')
);

export const razorpayClient = isConfigured
  ? new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    })
  : null;

export const isRazorpayConfigured = isConfigured;
