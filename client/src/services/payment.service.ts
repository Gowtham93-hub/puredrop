import { Order } from '../types';
import { api } from './api';

export interface PaymentOrderResponse {
  mode: 'razorpay' | 'mock';
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  orderNumber: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
}

export const paymentService = {
  async createPaymentOrder(orderId: string): Promise<PaymentOrderResponse> {
    const res = await api.post('/payments/create-order', { orderId });
    return res.data.data;
  },
  async verifyPayment(payload: {
    orderId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    isMock?: boolean;
  }): Promise<{ order: Order }> {
    const res = await api.post('/payments/verify', payload);
    return res.data.data;
  },
  async recordFailure(orderId: string, reason?: string): Promise<Order> {
    const res = await api.post('/payments/fail', { orderId, reason });
    return res.data.data.order;
  },
};
