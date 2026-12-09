import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { BottleSize } from '../../types';
import { formatCurrency } from '../../utils/format';
import { Button } from '../ui/button';

export function CartDrawer() {
  const { cart, isDrawerOpen, closeDrawer, updateItem, removeItem } = useCart();
  const navigate = useNavigate();

  const remainingForFreeShipping = Math.max(
    0,
    cart.settings.freeShippingThreshold - cart.subtotal
  );

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-50 bg-[#243B2A]/40 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-[#FFF9F0] shadow-2xl flex flex-col border-l border-[#EAE0D0]"
          >
            <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#EAE0D0]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#596B36]" />
                <h2 className="font-display text-2xl font-bold text-[#243B2A]">Your Cart</h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart"
                className="p-2 rounded-lg text-[#76533A] hover:bg-[#FFF9F0] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.items.length > 0 && (
              <div className="px-6 py-2.5 bg-[#596B36]/10 text-xs font-medium text-[#243B2A] border-b border-[#EAE0D0]">
                {remainingForFreeShipping === 0
                  ? 'You have unlocked FREE delivery on this order!'
                  : `Add ${formatCurrency(remainingForFreeShipping)} more for FREE delivery.`}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {cart.items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="h-16 w-16 rounded-full bg-[#F4ECE0] flex items-center justify-center">
                    <ShoppingBag className="h-7 w-7 text-[#76533A]" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#243B2A]">
                      Your cart is empty
                    </h3>
                    <p className="text-sm text-[#76533A] mt-1">
                      Explore our freshly milled traditional oils.
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      closeDrawer();
                      navigate('/shop');
                    }}
                  >
                    Explore Our Oils
                  </Button>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3.5 p-3.5 rounded-2xl bg-white border border-[#EAE0D0]"
                  >
                    <img
                      src={item.image || '/images/groundnut-oil.jpg'}
                      alt={item.name}
                      className="h-20 w-20 rounded-xl object-cover shrink-0 bg-[#F4ECE0]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/products/${item.slug}`}
                          onClick={closeDrawer}
                          className="font-semibold text-sm text-[#243B2A] hover:text-[#596B36] truncate"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove item"
                          className="text-[#76533A]/60 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-1.5 flex items-center gap-2">
                        <select
                          aria-label="Bottle size"
                          value={item.bottleSize}
                          onChange={(e) =>
                            updateItem(item.id, { bottleSize: e.target.value as BottleSize })
                          }
                          className="text-xs rounded-lg border border-[#E2D6C3] bg-[#FFF9F0] px-2 py-1 text-[#243B2A]"
                        >
                          {item.availableSizes.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <span className="text-xs text-[#76533A]">
                          {formatCurrency(item.unitPrice)} each
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center rounded-lg border border-[#E2D6C3] bg-[#FFF9F0]">
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity > 1
                                ? updateItem(item.id, { quantity: item.quantity - 1 })
                                : removeItem(item.id)
                            }
                            className="p-1.5 text-[#243B2A] cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateItem(item.id, { quantity: item.quantity + 1 })}
                            className="p-1.5 text-[#243B2A] cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="font-bold text-sm text-[#243B2A]">
                          {formatCurrency(item.totalPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.items.length > 0 && (
              <div className="p-6 bg-white border-t border-[#EAE0D0] space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#76533A]">
                    <span>Subtotal</span>
                    <span>{formatCurrency(cart.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#76533A]">
                    <span>Delivery</span>
                    <span>
                      {cart.deliveryFee === 0 ? 'FREE' : formatCurrency(cart.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#243B2A] pt-2 border-t border-[#F0E7D8]">
                    <span>Estimated Total</span>
                    <span>{formatCurrency(cart.totalAmount)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      closeDrawer();
                      navigate('/cart');
                    }}
                  >
                    View Cart
                  </Button>
                  <Button
                    variant="forest"
                    onClick={() => {
                      closeDrawer();
                      navigate('/checkout');
                    }}
                  >
                    Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
