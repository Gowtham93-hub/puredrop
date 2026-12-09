import { BottleSize, Cart } from '../types';
import { api } from './api';

export const cartService = {
  async getCart(): Promise<Cart> {
    const res = await api.get('/cart');
    return res.data.data.cart;
  },
  async addItem(data: { productId: string; bottleSize: BottleSize; quantity: number }): Promise<Cart> {
    const res = await api.post('/cart/items', data);
    return res.data.data.cart;
  },
  async updateItem(
    itemId: string,
    data: { bottleSize?: BottleSize; quantity?: number }
  ): Promise<Cart> {
    const res = await api.put(`/cart/items/${itemId}`, data);
    return res.data.data.cart;
  },
  async removeItem(itemId: string): Promise<Cart> {
    const res = await api.delete(`/cart/items/${itemId}`);
    return res.data.data.cart;
  },
  async applyCoupon(code: string): Promise<Cart> {
    const res = await api.post('/cart/coupon', { code });
    return res.data.data.cart;
  },
  async removeCoupon(): Promise<Cart> {
    const res = await api.delete('/cart/coupon');
    return res.data.data.cart;
  },
};
