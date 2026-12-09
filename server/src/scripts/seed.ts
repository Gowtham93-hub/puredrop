import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import '../config/env.js';
import { Coupon } from '../models/Coupon.js';
import { InventoryTransaction } from '../models/InventoryTransaction.js';
import { Product } from '../models/Product.js';
import { StoreSettings } from '../models/StoreSettings.js';
import { User } from '../models/User.js';
import { INITIAL_PRODUCTS } from './seedData.js';

async function runSeed() {
  await connectDatabase();

  console.log('[Seed] Seeding PUREDROP database...');

  // 1. Store Settings
  await StoreSettings.findOneAndUpdate(
    { singletonKey: 'default' },
    { $setOnInsert: { singletonKey: 'default' } },
    { upsert: true, new: true }
  );

  // 2. Initial 4 Oil Products (upsert by slug so re-running is idempotent)
  for (const item of INITIAL_PRODUCTS) {
    const existing = await Product.findOne({ slug: item.slug });
    if (!existing) {
      const product = await Product.create(item);
      await InventoryTransaction.create({
        product: product._id,
        type: 'restock',
        litresDelta: product.stockLitres,
        balanceAfterLitres: product.stockLitres,
        note: 'Initial mill batch stock via seed script',
      });
      console.log(`[Seed] Created product: ${item.name} (₹${item.pricePerLitre}/L)`);
    } else {
      console.log(`[Seed] Product already exists: ${item.name}`);
    }
  }

  // 3. Coupons
  const coupons = [
    {
      code: 'PURE10',
      discountType: 'percentage' as const,
      discountValue: 10,
      minOrderAmount: 500,
      maxDiscountAmount: 250,
      isActive: true,
    },
    {
      code: 'MILL50',
      discountType: 'flat' as const,
      discountValue: 50,
      minOrderAmount: 600,
      isActive: true,
    },
  ];

  for (const c of coupons) {
    await Coupon.findOneAndUpdate({ code: c.code }, { $setOnInsert: c }, { upsert: true });
  }

  // 4. Secure Admin Account Setup (from env vars, never hardcoded in frontend)
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.warn(
      '[Seed] SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD not set in .env — skipping admin creation.'
    );
  } else {
    const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await User.create({
        name: process.env.SEED_ADMIN_NAME || 'PUREDROP Admin',
        email: adminEmail.toLowerCase(),
        phone: process.env.SEED_ADMIN_PHONE || '9876543210',
        passwordHash,
        role: 'admin',
      });
      console.log(`[Seed] Created admin account: ${adminEmail}`);
    } else {
      console.log(`[Seed] Admin account already exists: ${adminEmail}`);
    }
  }

  console.log('[Seed] Done.');
  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  console.error('[Seed] Error:', err);
  await disconnectDatabase();
  process.exit(1);
});
