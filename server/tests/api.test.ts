import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { ensureSeededInDev } from '../src/scripts/seedData.js';

let server: http.Server;
let baseUrl: string;

async function apiRequest(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    cookie?: string;
  } = {}
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.cookie ? { Cookie: options.cookie } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const setCookie = res.headers.getSetCookie?.()?.[0];
  const data = await res.json();
  return { status: res.status, data, setCookie };
}

describe('PUREDROP E-Commerce API Integration', () => {
  before(async () => {
    process.env.USE_IN_MEMORY_DB = 'true';
    process.env.ENABLE_MOCK_PAYMENT = 'true';
    await connectDatabase();
    await ensureSeededInDev();

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
  });

  it('serves health check and 4 initial oils with dynamic bottle pricing', async () => {
    const health = await apiRequest('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.success, true);

    const list = await apiRequest('/api/products');
    assert.equal(list.status, 200);
    assert.equal(list.data.data.products.length, 4);

    const groundnut = list.data.data.products.find((p: any) => p.slug === 'groundnut-oil');
    assert.ok(groundnut);
    assert.equal(groundnut.pricePerLitre, 260);
    const pricesBySize = Object.fromEntries(
      groundnut.bottlePrices.map((b: any) => [b.size, b.price])
    );
    assert.deepEqual(pricesBySize, {
      '250 ml': 65,
      '500 ml': 130,
      '1 litre': 260,
      '2 litres': 520,
      '5 litres': 1300,
    });
  });

  it('supports customer registration, cart, coupon, COD order, stock deduction, and price immutability', async () => {
    // 1. Register customer
    const reg = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Customer',
        email: 'customer@example.com',
        phone: '9876543211',
        password: 'Password123',
      },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.setCookie);
    const customerCookie = reg.setCookie!.split(';')[0];

    // 2. Get groundnut oil id
    const prodRes = await apiRequest('/api/products/groundnut-oil');
    const groundnutId = prodRes.data.data.product.id;
    const initialStock = prodRes.data.data.product.stockLitres;

    // 3. Add 2 x 500 ml (1 litre total) to cart
    const addCart = await apiRequest('/api/cart/items', {
      method: 'POST',
      cookie: customerCookie,
      body: { productId: groundnutId, bottleSize: '500 ml', quantity: 2 },
    });
    assert.equal(addCart.status, 201);
    assert.equal(addCart.data.data.cart.subtotal, 260);

    // 4. Place COD order
    const orderRes = await apiRequest('/api/orders', {
      method: 'POST',
      cookie: customerCookie,
      body: {
        address: {
          name: 'Test Customer',
          phone: '9876543211',
          email: 'customer@example.com',
          houseAddress: '12A',
          street: 'Temple Street',
          city: 'Coimbatore',
          state: 'Tamil Nadu',
          pinCode: '641001',
        },
        paymentMethod: 'cod',
        idempotencyKey: 'test-order-key-1',
      },
    });
    assert.equal(orderRes.status, 201);
    const order = orderRes.data.data.order;
    assert.equal(order.subtotal, 260);
    assert.equal(order.items[0].pricePerLitreSnapshot, 260);

    // 5. Verify stock deducted by 1 litre
    const prodAfter = await apiRequest('/api/products/groundnut-oil');
    assert.equal(prodAfter.data.data.product.stockLitres, initialStock - 1);

    // 6. Admin logs in and changes Groundnut Oil price to ₹300/L
    const adminLogin = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: {
        email: process.env.SEED_ADMIN_EMAIL || 'admin@puredrop.in',
        password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@2026!',
      },
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.setCookie!.split(';')[0];

    const priceUpdate = await apiRequest(`/api/admin/products/${groundnutId}/price`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { pricePerLitre: 300, reason: 'Test price update' },
    });
    assert.equal(priceUpdate.status, 200);
    assert.equal(priceUpdate.data.data.product.pricePerLitre, 300);

    // 7. Verify previous order keeps immutable ₹260/L snapshot
    const oldOrderRes = await apiRequest(`/api/orders/${order._id}`, {
      cookie: customerCookie,
    });
    assert.equal(oldOrderRes.data.data.order.items[0].pricePerLitreSnapshot, 260);

    // 8. Customer cancels order and stock is restored
    const cancelRes = await apiRequest(`/api/orders/${order._id}/cancel`, {
      method: 'PATCH',
      cookie: customerCookie,
      body: { reason: 'Changed my mind' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.data.order.orderStatus, 'Cancelled');

    const prodRestored = await apiRequest('/api/products/groundnut-oil');
    assert.equal(prodRestored.data.data.product.stockLitres, initialStock);
  });
});
