import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { useCart } from '../contexts/CartContext';
import { BottleSize } from '../types';
import { formatCurrency } from '../utils/format';

export function CartPage() {
  const { cart, updateItem, removeItem, applyCoupon, removeCoupon } = useCart();
  const [couponInput, setCouponInput] = useState('');
  const navigate = useNavigate();

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    await applyCoupon(couponInput.trim());
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your Shopping Cart is Empty"
          description="Browse our cold-pressed Groundnut, Coconut, Castor, and Sesame oils to get started."
          actionLabel="Browse Oils"
          onAction={() => navigate('/shop')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 lg:pb-12">
      <h1 className="font-display text-4xl font-bold text-[#243B2A] mb-8">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Cart Lines */}
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <Card key={item.id} className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <img
                src={item.image || '/images/groundnut-oil.jpg'}
                alt={item.name}
                className="h-24 w-24 rounded-xl object-cover bg-[#F4ECE0] shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      to={`/products/${item.slug}`}
                      className="font-display text-xl font-bold text-[#243B2A] hover:text-[#596B36]"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#76533A]">
                      {formatCurrency(item.pricePerLitre)} / Litre
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-xs text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-3">
                    <select
                      aria-label="Select bottle size"
                      value={item.bottleSize}
                      onChange={(e) =>
                        updateItem(item.id, { bottleSize: e.target.value as BottleSize })
                      }
                      className="h-9 rounded-lg border border-[#D9CEBC] bg-[#FFF9F0] px-2.5 text-sm font-medium text-[#243B2A]"
                    >
                      {item.availableSizes.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center rounded-lg border border-[#D9CEBC] bg-[#FFF9F0]">
                      <button
                        type="button"
                        onClick={() =>
                          item.quantity > 1
                            ? updateItem(item.id, { quantity: item.quantity - 1 })
                            : removeItem(item.id)
                        }
                        className="p-2 text-[#243B2A] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateItem(item.id, { quantity: item.quantity + 1 })}
                        className="p-2 text-[#243B2A] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-[#76533A] block">
                      {formatCurrency(item.unitPrice)} × {item.quantity}
                    </span>
                    <span className="text-lg font-bold text-[#243B2A]">
                      {formatCurrency(item.totalPrice)}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-6 space-y-5 sticky top-24">
            <h2 className="font-display text-2xl font-bold text-[#243B2A]">Order Summary</h2>

            {/* Coupon */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#76533A] flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5" /> Promo Code (e.g. PURE10)
              </label>
              {cart.couponCode ? (
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-sm">
                  <span className="font-semibold text-emerald-800">{cart.couponCode} applied</span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-emerald-700 hover:text-red-600 cursor-pointer"
                    aria-label="Remove coupon"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                  />
                  <Button type="submit" variant="outline">
                    Apply
                  </Button>
                </div>
              )}
            </form>

            <div className="space-y-2.5 text-sm pt-2 border-t border-[#F0E7D8]">
              <div className="flex justify-between text-[#76533A]">
                <span>Subtotal</span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount</span>
                  <span>-{formatCurrency(cart.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#76533A]">
                <span>Delivery Charges</span>
                <span>{cart.deliveryFee === 0 ? 'FREE' : formatCurrency(cart.deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-[#76533A]">
                <span>GST ({cart.settings.taxRatePercent}%)</span>
                <span>{formatCurrency(cart.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-[#243B2A] pt-3 border-t border-[#EAE0D0]">
                <span>Total Payable</span>
                <span>{formatCurrency(cart.totalAmount)}</span>
              </div>
            </div>

            <Button
              size="lg"
              variant="forest"
              className="w-full"
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Card>
        </div>
      </div>

      {/* Sticky Mobile Cart Summary */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#EAE0D0] px-4 py-3 flex items-center justify-between shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div>
          <span className="text-xs text-[#76533A] block">Total Payable</span>
          <span className="text-lg font-bold text-[#243B2A]">
            {formatCurrency(cart.totalAmount)}
          </span>
        </div>
        <Button variant="forest" onClick={() => navigate('/checkout')}>
          Checkout
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
