import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Tag } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { adminService } from '../../services/admin.service';
import { getErrorMessage } from '../../services/api';
import { StoreSettings } from '../../types';

export function AdminSettingsPage() {
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: adminService.getSettings,
  });

  const { data: coupons } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: adminService.listCoupons,
  });

  const [form, setForm] = useState<Partial<StoreSettings>>({});
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 500,
  });

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () => adminService.updateSettings(form),
    onSuccess: () => {
      toast.success('Store settings saved!');
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['store-settings'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const createCouponMutation = useMutation({
    mutationFn: () => adminService.createCoupon(couponForm),
    onSuccess: () => {
      toast.success('Coupon created');
      setCouponForm({ code: '', discountType: 'percentage', discountValue: 10, minOrderAmount: 500 });
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const toggleCouponMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminService.toggleCoupon(id, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-coupons'] }),
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#243B2A]">Store Settings</h2>
        <p className="text-sm text-[#76533A]">
          Configure delivery charges, free shipping threshold, Cash on Delivery, tax, and store
          details.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate();
        }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <Card className="lg:col-span-7 p-6 space-y-4">
          <h3 className="font-display text-2xl font-bold text-[#243B2A]">General & Delivery</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Store Name</label>
              <Input
                value={form.storeName || ''}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Contact Email</label>
              <Input
                value={form.contactEmail || ''}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Contact Phone</label>
              <Input
                value={form.contactPhone || ''}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Opening Hours</label>
              <Input
                value={form.openingHours || ''}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold">Mill Address</label>
              <Input
                value={form.storeAddress || ''}
                onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold">Announcement Banner Text</label>
              <Input
                value={form.announcementText || ''}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#F0E7D8]">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Delivery Charge (₹)</label>
              <Input
                type="number"
                min={0}
                value={form.deliveryCharge ?? 60}
                onChange={(e) => setForm({ ...form, deliveryCharge: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Free Shipping Above (₹)</label>
              <Input
                type="number"
                min={0}
                value={form.freeShippingThreshold ?? 999}
                onChange={(e) =>
                  setForm({ ...form, freeShippingThreshold: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Tax Rate (%)</label>
              <Input
                type="number"
                min={0}
                max={28}
                value={form.taxRatePercent ?? 5}
                onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-[#FFF9F0] border border-[#EAE0D0]">
            <div>
              <p className="font-semibold text-sm text-[#243B2A]">Cash on Delivery (COD)</p>
              <p className="text-xs text-[#76533A]">
                Allow customers to choose Cash on Delivery at checkout
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.codEnabled)}
              onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
              className="h-5 w-5 accent-[#596B36] cursor-pointer"
            />
          </div>

          <Button type="submit" variant="forest" disabled={saveMutation.isPending}>
            <Save className="h-4 w-4" />
            {saveMutation.isPending ? 'Saving...' : 'Save Store Settings'}
          </Button>
        </Card>

        {/* Coupons Management */}
        <Card className="lg:col-span-5 p-6 space-y-5 h-fit">
          <h3 className="font-display text-2xl font-bold text-[#243B2A] flex items-center gap-2">
            <Tag className="h-5 w-5 text-[#596B36]" />
            Promo Coupons
          </h3>

          <div className="space-y-2.5">
            {(coupons || []).map((c: any) => (
              <div
                key={c._id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#FFF9F0] border border-[#EAE0D0] text-sm"
              >
                <div>
                  <span className="font-bold text-[#243B2A]">{c.code}</span>
                  <span className="text-xs text-[#76533A] block">
                    {c.discountType === 'percentage'
                      ? `${c.discountValue}% off`
                      : `₹${c.discountValue} off`}{' '}
                    (Min ₹{c.minOrderAmount})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    toggleCouponMutation.mutate({ id: c._id, isActive: !c.isActive })
                  }
                  className="cursor-pointer"
                >
                  <Badge variant={c.isActive ? 'success' : 'danger'}>
                    {c.isActive ? 'Active' : 'Disabled'}
                  </Badge>
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#F0E7D8] space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#76533A]">
              Create Coupon
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                placeholder="CODE (e.g. FESTIVE15)"
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                }
              />
              <select
                value={couponForm.discountType}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, discountType: e.target.value })
                }
                className="h-10 rounded-xl border border-[#D9CEBC] bg-white px-3 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
              <Input
                type="number"
                placeholder="Discount Value"
                value={couponForm.discountValue}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })
                }
              />
              <Input
                type="number"
                placeholder="Min Order (₹)"
                value={couponForm.minOrderAmount}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, minOrderAmount: Number(e.target.value) })
                }
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={!couponForm.code || createCouponMutation.isPending}
              onClick={() => createCouponMutation.mutate()}
            >
              <Plus className="h-4 w-4" />
              Add Coupon
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
