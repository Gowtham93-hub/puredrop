import { useQuery } from '@tanstack/react-query';
import { CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { getErrorMessage } from '../services/api';
import { orderService } from '../services/order.service';
import { PaymentOrderResponse, paymentService } from '../services/payment.service';
import { productService } from '../services/product.service';
import { BottleSize } from '../types';
import { formatCurrency } from '../utils/format';
import { calculateBottlePrice } from '../utils/pricing';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isBuyNow = searchParams.get('buyNow') === '1';
  const buyNowProductId = searchParams.get('productId') || '';
  const buyNowSize = (searchParams.get('size') || '1 litre') as BottleSize;
  const buyNowQty = Math.max(1, Number(searchParams.get('qty')) || 1);

  const { data: productsData } = useQuery({
    queryKey: ['checkout-products'],
    queryFn: () => productService.list({ limit: 50 }),
    enabled: isBuyNow,
  });

  const { data: storeSettings } = useQuery({
    queryKey: ['store-settings'],
    queryFn: productService.getStoreSettings,
  });

  const buyNowProduct = useMemo(
    () => productsData?.products.find((p) => p.id === buyNowProductId),
    [productsData, buyNowProductId]
  );

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mockPaymentModal, setMockPaymentModal] = useState<{
    orderId: string;
    paymentOrder: PaymentOrderResponse;
  } | null>(null);

  const [idempotencyKey] = useState(() => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    houseAddress: '',
    street: '',
    city: '',
    state: '',
    pinCode: '',
    deliveryInstructions: '',
  });

  useEffect(() => {
    if (user) {
      const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      setForm((prev) => ({
        ...prev,
        name: def?.name || prev.name || user.name,
        phone: def?.phone || prev.phone || user.phone,
        email: prev.email || user.email,
        houseAddress: def?.houseAddress || prev.houseAddress,
        street: def?.street || prev.street,
        city: def?.city || prev.city,
        state: def?.state || prev.state,
        pinCode: def?.pinCode || prev.pinCode,
      }));
    }
  }, [user]);

  const summary = useMemo(() => {
    if (isBuyNow && buyNowProduct) {
      const unitPrice = calculateBottlePrice(buyNowProduct.pricePerLitre, buyNowSize);
      const subtotal = Math.round(unitPrice * buyNowQty * 100) / 100;
      const threshold = storeSettings?.freeShippingThreshold ?? 999;
      const charge = storeSettings?.deliveryCharge ?? 60;
      const taxRate = storeSettings?.taxRatePercent ?? 5;
      const deliveryFee = subtotal >= threshold ? 0 : charge;
      const taxAmount = Math.round(((subtotal * taxRate) / 100) * 100) / 100;
      const totalAmount = Math.round((subtotal + deliveryFee + taxAmount) * 100) / 100;
      return {
        items: [
          {
            key: buyNowProduct.id,
            name: buyNowProduct.name,
            bottleSize: buyNowSize,
            quantity: buyNowQty,
            totalPrice: subtotal,
          },
        ],
        subtotal,
        discount: 0,
        deliveryFee,
        taxAmount,
        totalAmount,
      };
    }

    return {
      items: cart.items.map((i) => ({
        key: i.id,
        name: i.name,
        bottleSize: i.bottleSize,
        quantity: i.quantity,
        totalPrice: i.totalPrice,
      })),
      subtotal: cart.subtotal,
      discount: cart.discount,
      deliveryFee: cart.deliveryFee,
      taxAmount: cart.taxAmount,
      totalAmount: cart.totalAmount,
    };
  }, [isBuyNow, buyNowProduct, buyNowSize, buyNowQty, storeSettings, cart]);

  const codEnabled = storeSettings?.codEnabled ?? cart.settings.codEnabled;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (summary.items.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }

    setIsSubmitting(true);
    try {
      const order = await orderService.createOrder({
        address: form,
        paymentMethod,
        couponCode: isBuyNow ? null : cart.couponCode,
        idempotencyKey,
        ...(isBuyNow
          ? {
              items: [
                {
                  productId: buyNowProductId,
                  bottleSize: buyNowSize,
                  quantity: buyNowQty,
                },
              ],
            }
          : {}),
      });

      if (paymentMethod === 'cod') {
        await refreshCart();
        toast.success('Order placed with Cash on Delivery!');
        navigate(`/order-success/${order._id}`);
        return;
      }

      // Online payment via Razorpay
      const paymentOrder = await paymentService.createPaymentOrder(order._id);

      if (paymentOrder.mode === 'mock') {
        setMockPaymentModal({ orderId: order._id, paymentOrder });
        setIsSubmitting(false);
        return;
      }

      if (!window.Razorpay) {
        toast.error('Razorpay checkout script failed to load. Please refresh.');
        setIsSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: paymentOrder.keyId,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: 'PUREDROP Traditional Oil Mill',
        description: `Order ${paymentOrder.orderNumber}`,
        order_id: paymentOrder.razorpayOrderId,
        prefill: paymentOrder.prefill,
        theme: { color: '#243B2A' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await paymentService.verifyPayment({
              orderId: order._id,
              ...response,
            });
            await refreshCart();
            toast.success('Payment verified and order confirmed!');
            navigate(`/order-success/${order._id}`);
          } catch (err) {
            toast.error(getErrorMessage(err, 'Payment verification failed'));
          }
        },
        modal: {
          ondismiss: async () => {
            await paymentService.recordFailure(order._id, 'Checkout dismissed by user');
            toast.error('Payment was not completed. You can retry from your orders.');
            navigate(`/orders/${order._id}`);
          },
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to place order'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMockSuccess = async () => {
    if (!mockPaymentModal) return;
    try {
      await paymentService.verifyPayment({
        orderId: mockPaymentModal.orderId,
        razorpay_order_id: mockPaymentModal.paymentOrder.razorpayOrderId,
        razorpay_payment_id: `pay_mock_${Date.now()}`,
        razorpay_signature: 'mock_valid_signature',
        isMock: true,
      });
      await refreshCart();
      toast.success('Payment verified and order confirmed!');
      navigate(`/order-success/${mockPaymentModal.orderId}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleMockFailure = async () => {
    if (!mockPaymentModal) return;
    await paymentService.recordFailure(mockPaymentModal.orderId, 'Simulated payment failure');
    setMockPaymentModal(null);
    toast.error('Payment failed. Order saved with failed payment status.');
    navigate(`/orders/${mockPaymentModal.orderId}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-4xl font-bold text-[#243B2A] mb-8">Secure Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Saved Addresses */}
          {user && user.addresses.length > 0 && (
            <Card className="p-5 space-y-3">
              <h2 className="font-display text-xl font-bold text-[#243B2A]">
                Use Saved Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {user.addresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        name: addr.name,
                        phone: addr.phone,
                        houseAddress: addr.houseAddress,
                        street: addr.street,
                        city: addr.city,
                        state: addr.state,
                        pinCode: addr.pinCode,
                      }))
                    }
                    className="p-3 rounded-xl border border-[#D9CEBC] bg-[#FFF9F0]/60 text-left hover:border-[#596B36] transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-bold uppercase text-[#596B36]">{addr.label}</span>
                    <p className="text-sm font-semibold text-[#243B2A]">{addr.name}</p>
                    <p className="text-xs text-[#76533A] truncate">
                      {addr.houseAddress}, {addr.street}, {addr.city} - {addr.pinCode}
                    </p>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* Shipping Form */}
          <Card className="p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#243B2A]">
              Delivery Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">Full Name *</label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">Mobile Number *</label>
                <Input
                  required
                  pattern="[6-9][0-9]{9}"
                  placeholder="10-digit mobile number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-[#243B2A]">Email Address *</label>
                <Input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">
                  House / Flat / Building *
                </label>
                <Input
                  required
                  value={form.houseAddress}
                  onChange={(e) => setForm({ ...form, houseAddress: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">Street / Locality *</label>
                <Input
                  required
                  value={form.street}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">City *</label>
                <Input
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">State *</label>
                <Input
                  required
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">PIN Code *</label>
                <Input
                  required
                  pattern="[0-9]{6}"
                  placeholder="6-digit PIN"
                  value={form.pinCode}
                  onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">
                  Delivery Instructions (Optional)
                </label>
                <Input
                  placeholder="Landmark or gate instructions"
                  value={form.deliveryInstructions}
                  onChange={(e) => setForm({ ...form, deliveryInstructions: e.target.value })}
                />
              </div>
            </div>
          </Card>

          {/* Payment Method */}
          <Card className="p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#243B2A]">Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('razorpay')}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  paymentMethod === 'razorpay'
                    ? 'border-[#596B36] bg-[#596B36]/8 ring-2 ring-[#596B36]/30'
                    : 'border-[#D9CEBC] bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm text-[#243B2A]">
                  <CreditCard className="h-4 w-4 text-[#596B36]" />
                  Online Payment (Razorpay)
                </div>
                <p className="text-xs text-[#76533A] mt-1">
                  UPI, Credit/Debit Cards, Net Banking
                </p>
              </button>

              {codEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    paymentMethod === 'cod'
                      ? 'border-[#596B36] bg-[#596B36]/8 ring-2 ring-[#596B36]/30'
                      : 'border-[#D9CEBC] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-[#243B2A]">
                    <Truck className="h-4 w-4 text-[#596B36]" />
                    Cash on Delivery
                  </div>
                  <p className="text-xs text-[#76533A] mt-1">Pay when your order arrives</p>
                </button>
              )}
            </div>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <Card className="p-6 space-y-5 sticky top-24">
            <h2 className="font-display text-2xl font-bold text-[#243B2A]">Order Summary</h2>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {summary.items.map((item) => (
                <div key={item.key} className="flex justify-between text-sm">
                  <div>
                    <p className="font-semibold text-[#243B2A]">{item.name}</p>
                    <p className="text-xs text-[#76533A]">
                      {item.bottleSize} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold text-[#243B2A]">
                    {formatCurrency(item.totalPrice)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm pt-4 border-t border-[#F0E7D8]">
              <div className="flex justify-between text-[#76533A]">
                <span>Subtotal</span>
                <span>{formatCurrency(summary.subtotal)}</span>
              </div>
              {summary.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount</span>
                  <span>-{formatCurrency(summary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#76533A]">
                <span>Delivery</span>
                <span>
                  {summary.deliveryFee === 0 ? 'FREE' : formatCurrency(summary.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#76533A]">
                <span>GST</span>
                <span>{formatCurrency(summary.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-[#243B2A] pt-3 border-t border-[#EAE0D0]">
                <span>Final Payable</span>
                <span>{formatCurrency(summary.totalAmount)}</span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              variant="forest"
              disabled={isSubmitting || summary.items.length === 0}
              className="w-full"
            >
              <Lock className="h-4 w-4" />
              {isSubmitting ? 'Processing...' : 'Place Order'}
            </Button>

            <p className="text-xs text-center text-[#76533A] flex items-center justify-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#596B36]" />
              Server-verified pricing & encrypted checkout
            </p>
          </Card>
        </div>
      </form>

      {/* Local Dev Mock Razorpay Modal */}
      {mockPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-6 space-y-5">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                Local Development Payment Mode
              </span>
              <h3 className="font-display text-2xl font-bold text-[#243B2A] pt-2">
                Razorpay Checkout Simulation
              </h3>
              <p className="text-sm text-[#76533A]">
                Order <strong>{mockPaymentModal.paymentOrder.orderNumber}</strong> • Amount:{' '}
                <strong>{formatCurrency(mockPaymentModal.paymentOrder.amount / 100)}</strong>
              </p>
            </div>
            <div className="space-y-2.5">
              <Button variant="forest" className="w-full" onClick={handleMockSuccess}>
                Simulate Successful Payment (UPI / Card)
              </Button>
              <Button variant="outline" className="w-full text-red-600" onClick={handleMockFailure}>
                Simulate Payment Failure
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
