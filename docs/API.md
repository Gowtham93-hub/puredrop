# PUREDROP REST API Documentation

Base URL: `/api`

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Optional message",
  "data": {}
}
```
Errors return `{ "success": false, "message": "...", "code": "..." }`.

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register customer account (`name`, `email`, `phone`, `password`). Sets HTTP-only `puredrop_token` cookie.
- `POST /api/auth/login` — Authenticate and set HTTP-only cookie.
- `POST /api/auth/logout` — Clear auth cookie.
- `GET /api/auth/me` — Return current authenticated user or `null`.
- `POST /api/auth/forgot-password` — Request password reset email.
- `POST /api/auth/reset-password` — Reset password with token.
- `PATCH /api/auth/profile` — Update profile (`name`, `phone`).
- `POST /api/auth/addresses` — Add saved delivery address.
- `PUT /api/auth/addresses/:addressId` — Update saved address.
- `DELETE /api/auth/addresses/:addressId` — Remove saved address.

## Products (`/api/products`)
- `GET /api/products` — List active products (`search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`). Includes dynamically calculated `bottlePrices`.
- `GET /api/products/settings` — Public store settings (`deliveryCharge`, `freeShippingThreshold`, `codEnabled`, `taxRatePercent`, `announcementText`).
- `GET /api/products/:slug` — Product details, reviews, and related products.
- `POST /api/products/:id/reviews` — Submit/update a product review (auth required).
- `POST /api/products` — Create product (admin only).
- `PUT /api/products/:id` — Update product (admin only).
- `DELETE /api/products/:id` — Deactivate product (admin only).
- `POST /api/products/upload-image` — Upload product image (admin only, multipart `image`).

## Cart (`/api/cart`) — Auth Required
- `GET /api/cart` — Get user cart with server-computed line prices, delivery fee, tax, and discount.
- `POST /api/cart/items` — Add `{ productId, bottleSize, quantity }`.
- `PUT /api/cart/items/:id` — Update `{ bottleSize?, quantity? }`.
- `DELETE /api/cart/items/:id` — Remove cart line.
- `POST /api/cart/coupon` — Apply promo coupon `{ code }`.
- `DELETE /api/cart/coupon` — Remove applied coupon.

## Orders (`/api/orders`) — Auth Required
- `POST /api/orders` — Create order from cart or `items` (Buy Now). Performs atomic stock deduction in litres and stores immutable price snapshots.
- `GET /api/orders/my-orders` — List customer's orders.
- `GET /api/orders/:id` — Get order details and payment record.
- `PATCH /api/orders/:id/cancel` — Cancel eligible order and restore stock.

## Payments (`/api/payments`)
- `POST /api/payments/create-order` — Create Razorpay (or dev-only mock) payment order.
- `POST /api/payments/verify` — Verify Razorpay HMAC-SHA256 signature and mark order paid.
- `POST /api/payments/fail` — Record failed payment attempt.
- `POST /api/payments/webhook` — Razorpay webhook (`payment.captured`, `payment.failed`, `refund.processed`) with signature verification & idempotency.

## Admin (`/api/admin`) — Admin Role Required
- `GET /api/admin/dashboard` — KPIs, best sellers, low-stock alerts, 14-day sales chart, recent orders.
- `GET /api/admin/products` — List all products including inactive.
- `PATCH /api/admin/products/:id/price` — Update `pricePerLitre` (immediate or scheduled) and log `PriceHistory`.
- `GET /api/admin/price-history` — View price audit log.
- `POST /api/admin/products/:id/inventory` — Restock or adjust stock in litres.
- `GET /api/admin/inventory/transactions` — View inventory ledger.
- `GET /api/admin/orders` — Search & filter all orders.
- `PATCH /api/admin/orders/:id/status` — Update order status & send email notification.
- `GET /api/admin/customers` — List/search customers with order stats.
- `GET /api/admin/customers/:id` — Customer profile & order history.
- `PATCH /api/admin/customers/:id/restrict` — Restrict/unrestrict customer account.
- `GET /api/admin/reports` — Daily, weekly, monthly revenue & product/size sales.
- `GET /api/admin/reports/export-csv` — Download orders CSV report.
- `GET /api/admin/settings` / `PUT /api/admin/settings` — Manage store settings.
- `GET /api/admin/coupons` / `POST /api/admin/coupons` / `PATCH /api/admin/coupons/:id` — Manage coupons.
