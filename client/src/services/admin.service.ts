import { Order, OrderStatus, Product, StoreSettings } from '../types';
import { api } from './api';

export const adminService = {
  async getDashboard() {
    const res = await api.get('/admin/dashboard');
    return res.data.data;
  },
  async listProducts(params: { search?: string; category?: string } = {}): Promise<{
    products: Product[];
  }> {
    const res = await api.get('/admin/products', { params });
    return res.data.data;
  },
  async createProduct(data: Partial<Product>): Promise<Product> {
    const res = await api.post('/products', data);
    return res.data.data.product;
  },
  async updateProduct(id: string, data: Partial<Product>): Promise<Product> {
    const res = await api.put(`/products/${id}`, data);
    return res.data.data.product;
  },
  async deactivateProduct(id: string): Promise<Product> {
    const res = await api.delete(`/products/${id}`);
    return res.data.data.product;
  },
  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);
    const res = await api.post('/products/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data.url;
  },
  async updatePrice(
    productId: string,
    payload: { pricePerLitre: number; reason?: string; effectiveAt?: string | null }
  ): Promise<Product> {
    const res = await api.patch(`/admin/products/${productId}/price`, payload);
    return res.data.data.product;
  },
  async getPriceHistory(productId?: string) {
    const res = await api.get('/admin/price-history', { params: { productId } });
    return res.data.data.history;
  },
  async adjustInventory(
    productId: string,
    payload: { type: 'restock' | 'manual_adjustment'; litresDelta: number; note: string }
  ) {
    const res = await api.post(`/admin/products/${productId}/inventory`, payload);
    return res.data.data;
  },
  async getInventoryTransactions(productId?: string) {
    const res = await api.get('/admin/inventory/transactions', { params: { productId } });
    return res.data.data.transactions;
  },
  async listOrders(params: { status?: string; search?: string; page?: number } = {}): Promise<{
    orders: Order[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await api.get('/admin/orders', { params });
    return res.data.data;
  },
  async updateOrderStatus(
    orderId: string,
    payload: { orderStatus: OrderStatus; note?: string }
  ): Promise<Order> {
    const res = await api.patch(`/admin/orders/${orderId}/status`, payload);
    return res.data.data.order;
  },
  async listCustomers(search?: string) {
    const res = await api.get('/admin/customers', { params: { search } });
    return res.data.data.customers;
  },
  async getCustomerDetails(id: string) {
    const res = await api.get(`/admin/customers/${id}`);
    return res.data.data;
  },
  async restrictCustomer(id: string, isRestricted: boolean) {
    const res = await api.patch(`/admin/customers/${id}/restrict`, { isRestricted });
    return res.data.data.customer;
  },
  async getReports() {
    const res = await api.get('/admin/reports');
    return res.data.data;
  },
  async getSettings(): Promise<StoreSettings> {
    const res = await api.get('/admin/settings');
    return res.data.data.settings;
  },
  async updateSettings(data: Partial<StoreSettings>): Promise<StoreSettings> {
    const res = await api.put('/admin/settings', data);
    return res.data.data.settings;
  },
  async listCoupons() {
    const res = await api.get('/admin/coupons');
    return res.data.data.coupons;
  },
  async createCoupon(data: Record<string, unknown>) {
    const res = await api.post('/admin/coupons', data);
    return res.data.data.coupon;
  },
  async toggleCoupon(id: string, isActive: boolean) {
    const res = await api.patch(`/admin/coupons/${id}`, { isActive });
    return res.data.data.coupon;
  },
};
