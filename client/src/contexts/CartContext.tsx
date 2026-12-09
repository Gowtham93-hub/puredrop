import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '../services/api';
import { cartService } from '../services/cart.service';
import { productService } from '../services/product.service';
import { BottleSize, Cart, CartItem, Product } from '../types';
import { calculateBottlePrice, getBottleVolumeLitres } from '../utils/pricing';
import { useAuth } from './AuthContext';

interface GuestCartLine {
  productId: string;
  bottleSize: BottleSize;
  quantity: number;
}

const GUEST_CART_KEY = 'puredrop_guest_cart_v1';

interface CartContextValue {
  cart: Cart;
  itemCount: number;
  isLoading: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  refreshCart: () => Promise<void>;
  addToCart: (product: Product, bottleSize: BottleSize, quantity?: number) => Promise<void>;
  updateItem: (itemId: string, data: { bottleSize?: BottleSize; quantity?: number }) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
}

const EMPTY_CART: Cart = {
  items: [],
  subtotal: 0,
  deliveryFee: 0,
  discount: 0,
  taxAmount: 0,
  totalAmount: 0,
  couponCode: null,
  settings: {
    freeShippingThreshold: 999,
    deliveryCharge: 60,
    taxRatePercent: 5,
    codEnabled: true,
  },
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadGuestCart(): GuestCartLine[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? (JSON.parse(raw) as GuestCartLine[]) : [];
  } catch {
    return [];
  }
}

function saveGuestCart(lines: GuestCartLine[]) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(lines));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [isLoading, setIsLoading] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const buildGuestCartSummary = useCallback(async (lines: GuestCartLine[]): Promise<Cart> => {
    const settings = await productService.getStoreSettings();
    if (lines.length === 0) {
      return {
        ...EMPTY_CART,
        settings: {
          freeShippingThreshold: settings.freeShippingThreshold,
          deliveryCharge: settings.deliveryCharge,
          taxRatePercent: settings.taxRatePercent,
          codEnabled: settings.codEnabled,
        },
      };
    }

    const { products } = await productService.list({ limit: 50 });
    const productMap = new Map(products.map((p) => [p.id, p]));

    const items: CartItem[] = [];
    for (const line of lines) {
      const product = productMap.get(line.productId);
      if (!product) continue;
      const unitPrice = calculateBottlePrice(product.pricePerLitre, line.bottleSize);
      items.push({
        id: `${line.productId}::${line.bottleSize}`,
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: product.images[0] || '',
        availableSizes: product.availableSizes,
        bottleSize: line.bottleSize,
        volumeLitres: getBottleVolumeLitres(line.bottleSize),
        quantity: line.quantity,
        pricePerLitre: product.pricePerLitre,
        unitPrice,
        totalPrice: Math.round(unitPrice * line.quantity * 100) / 100,
        stockLitres: product.stockLitres,
      });
    }

    const subtotal = Math.round(items.reduce((s, i) => s + i.totalPrice, 0) * 100) / 100;
    const deliveryFee =
      items.length === 0 || subtotal >= settings.freeShippingThreshold
        ? 0
        : settings.deliveryCharge;
    const taxAmount = Math.round(((subtotal * settings.taxRatePercent) / 100) * 100) / 100;
    const totalAmount = Math.round((subtotal + deliveryFee + taxAmount) * 100) / 100;

    return {
      items,
      subtotal,
      deliveryFee,
      discount: 0,
      taxAmount,
      totalAmount,
      couponCode: null,
      settings: {
        freeShippingThreshold: settings.freeShippingThreshold,
        deliveryCharge: settings.deliveryCharge,
        taxRatePercent: settings.taxRatePercent,
        codEnabled: settings.codEnabled,
      },
    };
  }, []);

  const refreshCart = useCallback(async () => {
    if (authLoading) return;
    setIsLoading(true);
    try {
      if (isAuthenticated) {
        // Merge any guest cart lines into server cart upon login
        const guestLines = loadGuestCart();
        if (guestLines.length > 0) {
          for (const line of guestLines) {
            try {
              await cartService.addItem(line);
            } catch {
              // Ignore individual stock errors during merge
            }
          }
          saveGuestCart([]);
        }
        const serverCart = await cartService.getCart();
        setCart(serverCart);
      } else {
        const guestLines = loadGuestCart();
        const guestCart = await buildGuestCartSummary(guestLines);
        setCart(guestCart);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, isAuthenticated, buildGuestCartSummary]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (product: Product, bottleSize: BottleSize, quantity = 1) => {
    try {
      if (isAuthenticated) {
        const updated = await cartService.addItem({
          productId: product.id,
          bottleSize,
          quantity,
        });
        setCart(updated);
      } else {
        const lines = loadGuestCart();
        const existing = lines.find(
          (l) => l.productId === product.id && l.bottleSize === bottleSize
        );
        const nextQty = (existing ? existing.quantity : 0) + quantity;
        const neededLitres = getBottleVolumeLitres(bottleSize) * nextQty;
        if (product.stockLitres < neededLitres) {
          toast.error(`Only ${product.stockLitres.toFixed(1)} L available in stock.`);
          return;
        }
        if (existing) {
          existing.quantity = nextQty;
        } else {
          lines.push({ productId: product.id, bottleSize, quantity });
        }
        saveGuestCart(lines);
        setCart(await buildGuestCartSummary(lines));
      }
      toast.success(`Added ${product.name} (${bottleSize}) to cart`);
      setIsDrawerOpen(true);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add item to cart'));
    }
  };

  const updateItem = async (
    itemId: string,
    data: { bottleSize?: BottleSize; quantity?: number }
  ) => {
    try {
      if (isAuthenticated) {
        const updated = await cartService.updateItem(itemId, data);
        setCart(updated);
      } else {
        const [productId, currentSize] = itemId.split('::') as [string, BottleSize];
        let lines = loadGuestCart();
        const target = lines.find(
          (l) => l.productId === productId && l.bottleSize === currentSize
        );
        if (!target) return;
        const nextSize = data.bottleSize || target.bottleSize;
        const nextQty = data.quantity || target.quantity;

        if (data.bottleSize && data.bottleSize !== currentSize) {
          const dup = lines.find(
            (l) => l.productId === productId && l.bottleSize === nextSize
          );
          if (dup) {
            dup.quantity += nextQty;
            lines = lines.filter(
              (l) => !(l.productId === productId && l.bottleSize === currentSize)
            );
          } else {
            target.bottleSize = nextSize;
            target.quantity = nextQty;
          }
        } else {
          target.quantity = nextQty;
        }
        saveGuestCart(lines);
        setCart(await buildGuestCartSummary(lines));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update cart item'));
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      if (isAuthenticated) {
        const updated = await cartService.removeItem(itemId);
        setCart(updated);
      } else {
        const [productId, currentSize] = itemId.split('::');
        const lines = loadGuestCart().filter(
          (l) => !(l.productId === productId && l.bottleSize === currentSize)
        );
        saveGuestCart(lines);
        setCart(await buildGuestCartSummary(lines));
      }
      toast.success('Item removed from cart');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove item'));
    }
  };

  const applyCoupon = async (code: string) => {
    if (!isAuthenticated) {
      toast.info('Please log in to apply a coupon code.');
      return;
    }
    try {
      const updated = await cartService.applyCoupon(code);
      setCart(updated);
      toast.success(updated.couponMessage || 'Coupon applied');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid coupon code'));
    }
  };

  const removeCoupon = async () => {
    if (!isAuthenticated) return;
    try {
      const updated = await cartService.removeCoupon();
      setCart(updated);
      toast.success('Coupon removed');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        isLoading,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        refreshCart,
        addToCart,
        updateItem,
        removeItem,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
