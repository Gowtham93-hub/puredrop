import bcrypt from 'bcryptjs';
import { Coupon } from '../models/Coupon.js';
import { InventoryTransaction } from '../models/InventoryTransaction.js';
import { Product } from '../models/Product.js';
import { StoreSettings } from '../models/StoreSettings.js';
import { User } from '../models/User.js';
import { BOTTLE_SIZES } from '../utils/bottleSizes.js';

export const INITIAL_PRODUCTS = [
  {
    name: 'Groundnut Oil',
    slug: 'groundnut-oil',
    shortDescription:
      'Nutty, aromatic cold-pressed groundnut oil extracted slowly in traditional wooden chekkus.',
    description:
      'PUREDROP Groundnut Oil is extracted from sun-dried, hand-sorted peanuts using slow wooden chekku pressing. Unrefined and unfiltered through harsh chemicals, it retains its natural golden hue, mild roasted-nut aroma, and rich cooking stability for everyday Indian tempering, sautéing, and deep frying.',
    category: 'groundnut' as const,
    pricePerLitre: 260,
    availableSizes: [...BOTTLE_SIZES],
    stockLitres: 250,
    lowStockThresholdLitres: 30,
    images: ['/images/groundnut-oil.jpg'],
    extractionMethod:
      'Single-pressed at ambient temperature in a traditional Vaagai wood chekku without chemical solvents or bleaching.',
    storageInstructions:
      'Store in a cool, dry place away from direct sunlight. Use a dry spoon when pouring and keep tightly sealed.',
    deliveryInfo:
      'Freshly bottled at our Pollachi mill and dispatched within 24–48 hours in leak-proof food-grade packaging.',
    popularityScore: 95,
    averageRating: 4.8,
    reviewCount: 0,
    isActive: true,
  },
  {
    name: 'Coconut Oil',
    slug: 'coconut-oil',
    shortDescription:
      'Sweet, crystal-clear traditional coconut oil pressed from sun-dried Pollachi copra.',
    description:
      'Crafted from mature, sun-dried coconuts sourced from Pollachi groves, PUREDROP Coconut Oil is cold-pressed in small batches to preserve its fresh tropical aroma and natural clarity. Ideal for coastal cooking, traditional sweets, and everyday household use.',
    category: 'coconut' as const,
    pricePerLitre: 400,
    availableSizes: [...BOTTLE_SIZES],
    stockLitres: 180,
    lowStockThresholdLitres: 25,
    images: ['/images/coconut-oil.jpg'],
    extractionMethod:
      'Cold-pressed from sulphur-free, sun-dried copra in a traditional wooden mill and naturally sediment-settled.',
    storageInstructions:
      'Keep in a cool, dry cabinet. Natural coconut oil may solidify below 24°C — warm gently in lukewarm water if needed.',
    deliveryInfo:
      'Dispatched fresh within 24–48 hours. Sealed with tamper-evident caps for safe transit.',
    popularityScore: 92,
    averageRating: 4.9,
    reviewCount: 0,
    isActive: true,
  },
  {
    name: 'Castor Oil',
    slug: 'castor-oil',
    shortDescription:
      'Thick, pure cold-pressed castor oil prepared using time-honored traditional methods.',
    description:
      'PUREDROP Castor Oil is carefully cold-pressed from selected castor seeds without solvent extraction. Known for its rich viscosity and pale amber clarity, it is bottled fresh in small batches to ensure purity and consistency.',
    category: 'castor' as const,
    pricePerLitre: 240,
    availableSizes: [...BOTTLE_SIZES],
    stockLitres: 140,
    lowStockThresholdLitres: 20,
    images: ['/images/castor-oil.jpg'],
    extractionMethod:
      'First-press cold extraction from cleaned castor seeds without hexane or chemical refining.',
    storageInstructions:
      'Store upright in a cool, dark place away from moisture and direct heat.',
    deliveryInfo:
      'Packed in sturdy, leak-proof bottles and shipped within 24–48 hours across India.',
    popularityScore: 78,
    averageRating: 4.7,
    reviewCount: 0,
    isActive: true,
  },
  {
    name: 'Sesame Oil',
    slug: 'sesame-oil',
    shortDescription:
      'Rich, fragrant gingelly oil pressed with a hint of palm jaggery in wooden mills.',
    description:
      'PUREDROP Sesame Oil (Nallennai / Gingelly Oil) is pressed from black and white sesame seeds in traditional wooden chekkus with a touch of natural palm jaggery, following centuries-old South Indian milling craft. Its deep amber colour and warm aroma elevate idli podi, pickles, curries, and traditional dishes.',
    category: 'sesame' as const,
    pricePerLitre: 370,
    availableSizes: [...BOTTLE_SIZES],
    stockLitres: 200,
    lowStockThresholdLitres: 25,
    images: ['/images/sesame-oil.jpg'],
    extractionMethod:
      'Slow wooden-chekku extraction from roasted sesame seeds blended with natural palm jaggery.',
    storageInstructions:
      'Keep tightly capped in a cool, dry place away from direct sunlight.',
    deliveryInfo:
      'Freshly milled and dispatched within 24–48 hours with cushioned protective packaging.',
    popularityScore: 89,
    averageRating: 4.9,
    reviewCount: 0,
    isActive: true,
  },
];

export async function ensureSeededInDev(): Promise<void> {
  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    for (const item of INITIAL_PRODUCTS) {
      const product = await Product.create(item);
      await InventoryTransaction.create({
        product: product._id,
        type: 'restock',
        litresDelta: product.stockLitres,
        balanceAfterLitres: product.stockLitres,
        note: 'Initial mill batch stock',
      });
    }
    console.log('[Seed] Created 4 initial PUREDROP oil products');
  }

  const settingsCount = await StoreSettings.countDocuments();
  if (settingsCount === 0) {
    await StoreSettings.create({ singletonKey: 'default' });
  }

  const couponCount = await Coupon.countDocuments();
  if (couponCount === 0) {
    await Coupon.create([
      {
        code: 'PURE10',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 500,
        maxDiscountAmount: 250,
        isActive: true,
      },
      {
        code: 'MILL50',
        discountType: 'flat',
        discountValue: 50,
        minOrderAmount: 600,
        isActive: true,
      },
    ]);
  }

  // Ensure an admin account exists in dev if SEED_ADMIN_EMAIL & SEED_ADMIN_PASSWORD are provided
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@puredrop.in';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@2026!';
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
    console.log(`[Seed] Admin user created for ${adminEmail}`);
  }
}
