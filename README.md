# PUREDROP — Premium Traditional Oil Mill E-Commerce Platform

> **"Pure Oils. Traditional Roots. Healthy Living."**

A full-stack, production-oriented e-commerce platform for **PUREDROP**, a traditional Indian oil mill selling wood-pressed Groundnut, Coconut, Castor, and Sesame oils.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Radix/shadcn-style UI, Framer Motion, React Router v7, TanStack Query, Sonner
- **Backend:** Node.js, Express.js, TypeScript, MongoDB, Mongoose, Zod, Helmet, Rate Limiting
- **Auth:** JWT in HTTP-only cookies, `bcryptjs` password hashing, role-based access control (`customer` & `admin`)
- **Payments:** Razorpay order creation, HMAC-SHA256 signature verification, idempotent webhook handler, configurable Cash on Delivery, and a dev-only mock payment mode (disabled in production)
- **Media & Email:** Cloudinary image upload + Nodemailer SMTP notifications

## Project Structure

```
puredrop/
├── client/                 # React + TypeScript + Vite storefront & admin UI
├── server/                 # Express + TypeScript + Mongoose REST API
├── docs/API.md             # REST API reference
├── .env.example            # Environment variable template
└── package.json            # Monorepo dev/build/seed scripts
```

## Installation & Local Development

1. **Install dependencies**
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` in the root directory and update values as needed:
   ```bash
   cp .env.example .env
   ```
   - Set `MONGODB_URI` to your MongoDB instance (or set `USE_IN_MEMORY_DB=true` for zero-setup local development).
   - Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` before running the seed script.

3. **Seed the database**
   ```bash
   npm run seed
   ```
   This seeds:
   - 4 initial oil products (Groundnut ₹260/L, Coconut ₹400/L, Castor ₹240/L, Sesame ₹370/L)
   - Default store settings & sample coupons (`PURE10`, `MILL50`)
   - Admin user from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`

4. **Start development servers**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

## Production Build & Deployment

1. Build both server and client:
   ```bash
   npm run build
   ```
2. Set `NODE_ENV=production`, a strong `JWT_SECRET`, production `MONGODB_URI`, `CLIENT_URL`, and live `RAZORPAY_*` keys. (`ENABLE_MOCK_PAYMENT` is automatically blocked when `NODE_ENV=production`.)
3. Start the production server:
   ```bash
   npm start
   ```
   The Express server serves the built `client/dist` static bundle and `/api` routes on `PORT`.

## Running Tests

```bash
npm test --prefix server
```
