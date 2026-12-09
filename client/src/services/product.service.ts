import { Product, Review, StoreSettings } from '../types';
import { api } from './api';

export interface ProductListParams {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  page?: number;
  limit?: number;
}

export const productService = {
  async list(params: ProductListParams = {}): Promise<{
    products: Product[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await api.get('/products', { params });
    return res.data.data;
  },
  async getBySlug(slug: string): Promise<{
    product: Product;
    reviews: Review[];
    relatedProducts: Product[];
  }> {
    const res = await api.get(`/products/${slug}`);
    return res.data.data;
  },
  async getStoreSettings(): Promise<StoreSettings> {
    const res = await api.get('/products/settings');
    return res.data.data.settings;
  },
  async addReview(
    productId: string,
    data: { rating: number; title: string; comment: string }
  ): Promise<Review[]> {
    const res = await api.post(`/products/${productId}/reviews`, data);
    return res.data.data.reviews;
  },
};
