import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Package, Plus, RefreshCw, Trash2, User as UserIcon } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, Skeleton } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { getErrorMessage } from '../services/api';
import { authService } from '../services/auth.service';
import { orderService } from '../services/order.service';
import { productService } from '../services/product.service';
import { Order } from '../types';
import { formatCurrency, formatDate } from '../utils/format';

export function AccountPage() {
  const { user, refreshUser } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'orders' | 'profile' | 'addresses'>('orders');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    name: user?.name || '',
    phone: user?.phone || '',
    houseAddress: '',
    street: '',
    city: '',
    state: '',
    pinCode: '',
    isDefault: true,
  });

  const { data: orders, isLoading: ordersLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: orderService.getMyOrders,
  });

  const profileMutation = useMutation({
    mutationFn: () => authService.updateProfile(profileForm),
    onSuccess: async () => {
      await refreshUser();
      toast.success('Profile updated');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const addAddrMutation = useMutation({
    mutationFn: () => authService.addAddress(addrForm),
    onSuccess: async () => {
      await refreshUser();
      setAddrForm({
        label: 'Home',
        name: user?.name || '',
        phone: user?.phone || '',
        houseAddress: '',
        street: '',
        city: '',
        state: '',
        pinCode: '',
        isDefault: false,
      });
      toast.success('Address saved');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteAddrMutation = useMutation({
    mutationFn: (id: string) => authService.deleteAddress(id),
    onSuccess: async () => {
      await refreshUser();
      toast.success('Address removed');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleReorder = async (order: Order) => {
    try {
      const { products } = await productService.list({ limit: 50 });
      const map = new Map(products.map((p) => [p.id, p]));
      for (const item of order.items) {
        const prod = map.get(item.product);
        if (prod) {
          await addToCart(prod, item.bottleSize, item.quantity);
        }
      }
      navigate('/cart');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not reorder items'));
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-[#243B2A]">
            Hello, {user?.name}
          </h1>
          <p className="text-sm text-[#76533A]">{user?.email}</p>
        </div>

        <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-[#EAE0D0]">
          {[
            { id: 'orders', label: 'Orders', icon: Package },
            { id: 'profile', label: 'Profile', icon: UserIcon },
            { id: 'addresses', label: 'Addresses', icon: MapPin },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#243B2A] text-[#FFF9F0]'
                  : 'text-[#76533A] hover:text-[#243B2A]'
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {ordersLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : !orders || orders.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <p className="font-display text-2xl font-bold text-[#243B2A]">No Orders Yet</p>
              <p className="text-sm text-[#76533A]">
                When you place your first oil order, you can track it right here.
              </p>
              <Link to="/shop">
                <Button className="mt-2">Shop Oils</Button>
              </Link>
            </Card>
          ) : (
            orders.map((order) => (
              <Card key={order._id} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0E7D8]">
                  <div>
                    <span className="font-bold text-[#243B2A]">{order.orderNumber}</span>
                    <span className="text-xs text-[#76533A] ml-3">
                      Placed on {formatDate(order.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        order.orderStatus === 'Delivered'
                          ? 'success'
                          : order.orderStatus === 'Cancelled'
                            ? 'danger'
                            : 'gold'
                      }
                    >
                      {order.orderStatus}
                    </Badge>
                    <Badge variant="outline" className="uppercase">
                      {order.paymentStatus}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-[#243B2A]">
                        {item.productNameSnapshot} ({item.bottleSize}) × {item.quantity}
                      </span>
                      <span className="font-semibold text-[#243B2A]">
                        {formatCurrency(item.totalPrice)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F0E7D8]">
                  <span className="font-bold text-base text-[#243B2A]">
                    Total: {formatCurrency(order.totalAmount)}
                  </span>
                  <div className="flex gap-2.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReorder(order)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Reorder
                    </Button>
                    <Link to={`/orders/${order._id}`}>
                      <Button size="sm" variant="forest">
                        View Details & Track
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'profile' && (
        <Card className="p-6 max-w-lg space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#243B2A]">Profile Details</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              profileMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#243B2A]">Full Name</label>
              <Input
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#243B2A]">Mobile Number</label>
              <Input
                required
                pattern="[6-9][0-9]{9}"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              />
            </div>
            <Button type="submit" disabled={profileMutation.isPending}>
              {profileMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </Card>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#243B2A]">Saved Addresses</h2>
            {!user?.addresses.length ? (
              <Card className="p-6 text-sm text-[#76533A]">No saved addresses yet.</Card>
            ) : (
              user.addresses.map((addr) => (
                <Card key={addr._id} className="p-5 flex justify-between items-start gap-4">
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant="gold">{addr.label}</Badge>
                      {addr.isDefault && <Badge variant="success">Default</Badge>}
                    </div>
                    <p className="font-bold text-[#243B2A]">{addr.name}</p>
                    <p className="text-[#76533A]">
                      {addr.houseAddress}, {addr.street}, {addr.city}, {addr.state} -{' '}
                      {addr.pinCode}
                    </p>
                    <p className="text-xs text-[#76533A]">Phone: {addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAddrMutation.mutate(addr._id)}
                    className="text-red-600 hover:bg-red-50 p-2 rounded-lg cursor-pointer"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              ))
            )}
          </div>

          <Card className="lg:col-span-6 p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#243B2A] flex items-center gap-2">
              <Plus className="h-5 w-5 text-[#596B36]" /> Add New Address
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addAddrMutation.mutate();
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <Input
                placeholder="Label (Home / Office)"
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
              />
              <Input
                required
                placeholder="Recipient Name"
                value={addrForm.name}
                onChange={(e) => setAddrForm({ ...addrForm, name: e.target.value })}
              />
              <Input
                required
                pattern="[6-9][0-9]{9}"
                placeholder="Mobile Number"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              />
              <Input
                required
                placeholder="House / Flat No."
                value={addrForm.houseAddress}
                onChange={(e) => setAddrForm({ ...addrForm, houseAddress: e.target.value })}
              />
              <Input
                required
                placeholder="Street / Locality"
                className="sm:col-span-2"
                value={addrForm.street}
                onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
              />
              <Input
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
              />
              <Input
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
              />
              <Input
                required
                pattern="[0-9]{6}"
                placeholder="6-digit PIN Code"
                value={addrForm.pinCode}
                onChange={(e) => setAddrForm({ ...addrForm, pinCode: e.target.value })}
              />
              <Button type="submit" disabled={addAddrMutation.isPending} className="sm:col-span-2">
                {addAddrMutation.isPending ? 'Saving...' : 'Save Address'}
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
