import { Address, User } from '../types';
import { api } from './api';

export const authService = {
  async me(): Promise<User | null> {
    const res = await api.get('/auth/me');
    return res.data.data.user;
  },
  async login(email: string, password: string): Promise<User> {
    const res = await api.post('/auth/login', { email, password });
    return res.data.data.user;
  },
  async register(data: { name: string; email: string; phone: string; password: string }): Promise<User> {
    const res = await api.post('/auth/register', data);
    return res.data.data.user;
  },
  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },
  async forgotPassword(email: string): Promise<string> {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data.message;
  },
  async resetPassword(token: string, password: string): Promise<string> {
    const res = await api.post('/auth/reset-password', { token, password });
    return res.data.message;
  },
  async updateProfile(data: { name?: string; phone?: string }): Promise<User> {
    const res = await api.patch('/auth/profile', data);
    return res.data.data.user;
  },
  async addAddress(address: Omit<Address, '_id'>): Promise<Address[]> {
    const res = await api.post('/auth/addresses', address);
    return res.data.data.addresses;
  },
  async updateAddress(addressId: string, address: Partial<Omit<Address, '_id'>>): Promise<Address[]> {
    const res = await api.put(`/auth/addresses/${addressId}`, address);
    return res.data.data.addresses;
  },
  async deleteAddress(addressId: string): Promise<Address[]> {
    const res = await api.delete(`/auth/addresses/${addressId}`);
    return res.data.data.addresses;
  },
};
