import { BottleSize, Order } from '../types';
import { api } from './api';

export const orderService = {
  async createOrder(payload: {
    address: {
      name: string;
      phone: string;
      email: string;
      houseAddress: string;
      street: string;
      city: string;
      state: string;
      pinCode: string;
      deliveryInstructions?: string;
    };
    paymentMethod: 'razorpay' | 'cod';
    couponCode?: string | null;
    idempotencyKey?: string;
    items?: Array<{ productId: string; bottleSize: BottleSize; quantity: number }>;
  }): Promise<Order> {
    const res = await api.post('/orders', payload);
    return res.data.data.order;
  },
  async getMyOrders(): Promise<Order[]> {
    const res = await api.get('/orders/my-orders');
    return res.data.data.orders;
  },
  async getOrderById(id: string): Promise<{ order: Order; payment: unknown }> {
    const res = await api.get(`/orders/${id}`);
    return res.data.data;
  },
  async cancelOrder(id: string, reason: string): Promise<Order> {
    const res = await api.patch(`/orders/${id}/cancel`, { reason });
    return res.data.data.order;
  },
};
