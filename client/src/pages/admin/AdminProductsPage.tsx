import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, IndianRupee, Plus, Power, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, Skeleton } from '../../components/ui/card';
import { Input, Textarea } from '../../components/ui/input';
import { adminService } from '../../services/admin.service';
import { getErrorMessage } from '../../services/api';
import { BOTTLE_SIZES, BottleSize, Product } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { calculateBottlePrice } from '../../utils/pricing';

export function AdminProductsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminService.listProducts(),
  });

  const { data: priceHistory } = useQuery({
    queryKey: ['admin-price-history'],
    queryFn: () => adminService.getPriceHistory(),
  });

  const [productModal, setProductModal] = useState<Partial<Product> | null>(null);
  const [priceModal, setPriceModal] = useState<Product | null>(null);
  const [newPrice, setNewPrice] = useState('');
  const [priceReason, setPriceReason] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [confirmPriceStep, setConfirmPriceStep] = useState(false);

  const saveProductMutation = useMutation({
    mutationFn: async (payload: Partial<Product>) => {
      if (payload.id) {
        return adminService.updateProduct(payload.id, payload);
      }
      return adminService.createProduct(payload);
    },
    onSuccess: () => {
      toast.success('Product saved!');
      setProductModal(null);
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (prod: Product) =>
      adminService.updateProduct(prod.id, { isActive: !prod.isActive }),
    onSuccess: () => {
      toast.success('Product availability updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updatePriceMutation = useMutation({
    mutationFn: () =>
      adminService.updatePrice(priceModal!.id, {
        pricePerLitre: Number(newPrice),
        reason: priceReason || 'Admin price update',
        effectiveAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      }),
    onSuccess: () => {
      toast.success(scheduledAt ? 'Price change scheduled!' : 'Price updated!');
      setPriceModal(null);
      setConfirmPriceStep(false);
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-price-history'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !productModal) return;
    try {
      const url = await adminService.uploadImage(file);
      setProductModal({ ...productModal, images: [url, ...(productModal.images || [])] });
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Image upload failed'));
    }
  };

  const openPriceEditor = (prod: Product) => {
    setPriceModal(prod);
    setNewPrice(String(prod.pricePerLitre));
    setPriceReason('');
    setScheduledAt('');
    setConfirmPriceStep(false);
  };

  const previewRate = Number(newPrice) || 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#243B2A]">
            Products & Price Management
          </h2>
          <p className="text-sm text-[#76533A]">
            Edit per-litre rates to dynamically recalculate all bottle sizes across the store.
          </p>
        </div>
        <Button
          variant="forest"
          onClick={() =>
            setProductModal({
              name: '',
              shortDescription: '',
              description: '',
              category: 'groundnut',
              pricePerLitre: 260,
              availableSizes: [...BOTTLE_SIZES],
              stockLitres: 100,
              images: ['/images/groundnut-oil.jpg'],
              isActive: true,
            })
          }
        >
          <Plus className="h-4 w-4" />
          Add New Oil
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(data?.products || []).map((prod) => (
            <Card key={prod.id} className="p-5 flex flex-col justify-between space-y-4">
              <div className="flex gap-4">
                <img
                  src={prod.images[0] || '/images/groundnut-oil.jpg'}
                  alt={prod.name}
                  className="h-20 w-20 rounded-xl object-cover bg-[#F4ECE0] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-bold text-[#243B2A] truncate">
                      {prod.name}
                    </h3>
                    <Badge variant={prod.isActive ? 'success' : 'danger'}>
                      {prod.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="text-sm font-bold text-[#596B36] mt-0.5">
                    {formatCurrency(prod.pricePerLitre)} / Litre
                  </p>
                  <p className="text-xs text-[#76533A] mt-1">
                    Stock: {prod.stockLitres.toFixed(1)} L • Sizes: {prod.availableSizes.join(', ')}
                  </p>
                  {prod.scheduledPriceChange && (
                    <p className="text-xs text-amber-700 mt-1 font-medium">
                      Scheduled: {formatCurrency(prod.scheduledPriceChange.newPricePerLitre)}/L on{' '}
                      {formatDateTime(prod.scheduledPriceChange.effectiveAt)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-[#F0E7D8]">
                <Button size="sm" variant="gold" onClick={() => openPriceEditor(prod)}>
                  <IndianRupee className="h-3.5 w-3.5" />
                  Edit Price
                </Button>
                <Button size="sm" variant="outline" onClick={() => setProductModal(prod)}>
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit Details
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => toggleActiveMutation.mutate(prod)}
                >
                  <Power className="h-3.5 w-3.5" />
                  {prod.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Price History Log */}
      <Card className="p-6 space-y-4">
        <h3 className="font-display text-2xl font-bold text-[#243B2A]">Price Change History</h3>
        {!priceHistory?.length ? (
          <p className="text-sm text-[#76533A]">No price changes recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#76533A] border-b border-[#EAE0D0]">
                  <th className="pb-2">Product</th>
                  <th className="pb-2">Old / L</th>
                  <th className="pb-2">New / L</th>
                  <th className="pb-2">Updated By</th>
                  <th className="pb-2">Reason</th>
                  <th className="pb-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7D8]">
                {priceHistory.map((h: any) => (
                  <tr key={h._id}>
                    <td className="py-2.5 font-semibold">{h.product?.name || 'Product'}</td>
                    <td className="py-2.5 text-[#76533A]">{formatCurrency(h.oldPricePerLitre)}</td>
                    <td className="py-2.5 font-bold text-[#596B36]">
                      {formatCurrency(h.newPricePerLitre)}
                    </td>
                    <td className="py-2.5 text-[#76533A]">{h.changedBy?.name || 'Admin'}</td>
                    <td className="py-2.5 text-[#76533A]">{h.reason}</td>
                    <td className="py-2.5 text-xs text-[#76533A]">{formatDateTime(h.changedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Price Management Modal with Live Bottle Price Preview & Confirmation */}
      {priceModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="max-w-lg w-full p-6 space-y-5">
            <h3 className="font-display text-2xl font-bold text-[#243B2A]">
              Update Price — {priceModal.name}
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">
                  New Price Per Litre (₹)
                </label>
                <Input
                  type="number"
                  min={1}
                  step="0.5"
                  value={newPrice}
                  onChange={(e) => {
                    setNewPrice(e.target.value);
                    setConfirmPriceStep(false);
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">
                  Schedule Effective Date (Optional)
                </label>
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#243B2A]">Reason / Note</label>
              <Input
                placeholder="e.g. Seasonal groundnut harvest rate update"
                value={priceReason}
                onChange={(e) => setPriceReason(e.target.value)}
              />
            </div>

            {/* Live Bottle Price Preview */}
            <div className="rounded-xl bg-[#FFF9F0] border border-[#EAE0D0] p-4 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#76533A] block">
                Dynamic Bottle Price Preview
              </span>
              <div className="grid grid-cols-5 gap-2 text-center">
                {BOTTLE_SIZES.map((sz) => (
                  <div key={sz} className="bg-white rounded-lg p-2 border border-[#EAE0D0]">
                    <span className="block text-[11px] text-[#76533A]">{sz}</span>
                    <span className="block text-sm font-bold text-[#243B2A]">
                      {formatCurrency(calculateBottlePrice(previewRate, sz))}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {confirmPriceStep && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
                Confirm: Change {priceModal.name} from {formatCurrency(priceModal.pricePerLitre)}/L
                to {formatCurrency(previewRate)}/L? Existing past orders will keep their original
                price snapshots.
              </div>
            )}

            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setPriceModal(null)}>
                Cancel
              </Button>
              {!confirmPriceStep ? (
                <Button
                  variant="gold"
                  disabled={previewRate <= 0}
                  onClick={() => setConfirmPriceStep(true)}
                >
                  Review & Confirm
                </Button>
              ) : (
                <Button
                  variant="forest"
                  disabled={updatePriceMutation.isPending}
                  onClick={() => updatePriceMutation.mutate()}
                >
                  {updatePriceMutation.isPending ? 'Applying...' : 'Apply Price Change'}
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      {productModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <Card className="max-w-xl w-full p-6 space-y-4 my-8">
            <h3 className="font-display text-2xl font-bold text-[#243B2A]">
              {productModal.id ? `Edit ${productModal.name}` : 'Create New Oil Product'}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveProductMutation.mutate(productModal);
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Product Name</label>
                  <Input
                    required
                    value={productModal.name || ''}
                    onChange={(e) => setProductModal({ ...productModal, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Category</label>
                  <select
                    value={productModal.category || 'groundnut'}
                    onChange={(e) =>
                      setProductModal({
                        ...productModal,
                        category: e.target.value as Product['category'],
                      })
                    }
                    className="h-10 w-full rounded-xl border border-[#D9CEBC] bg-white px-3 text-sm"
                  >
                    <option value="groundnut">Groundnut</option>
                    <option value="coconut">Coconut</option>
                    <option value="castor">Castor</option>
                    <option value="sesame">Sesame</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {!productModal.id && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Initial Price / Litre (₹)</label>
                    <Input
                      type="number"
                      required
                      min={1}
                      value={productModal.pricePerLitre || 260}
                      onChange={(e) =>
                        setProductModal({
                          ...productModal,
                          pricePerLitre: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Initial Stock (Litres)</label>
                    <Input
                      type="number"
                      required
                      min={0}
                      value={productModal.stockLitres ?? 100}
                      onChange={(e) =>
                        setProductModal({
                          ...productModal,
                          stockLitres: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold">Short Description</label>
                <Input
                  required
                  value={productModal.shortDescription || ''}
                  onChange={(e) =>
                    setProductModal({ ...productModal, shortDescription: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Full Description</label>
                <Textarea
                  required
                  value={productModal.description || ''}
                  onChange={(e) =>
                    setProductModal({ ...productModal, description: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Available Bottle Sizes</label>
                <div className="flex flex-wrap gap-2">
                  {BOTTLE_SIZES.map((sz) => {
                    const checked = (productModal.availableSizes || []).includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          const current = productModal.availableSizes || [];
                          const next = checked
                            ? current.filter((s) => s !== sz)
                            : [...current, sz];
                          setProductModal({ ...productModal, availableSizes: next as BottleSize[] });
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                          checked
                            ? 'bg-[#243B2A] text-white border-[#243B2A]'
                            : 'bg-white text-[#243B2A] border-[#D9CEBC]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Product Image</label>
                <div className="flex gap-2 items-center">
                  <Input
                    value={productModal.images?.[0] || ''}
                    onChange={(e) =>
                      setProductModal({ ...productModal, images: [e.target.value] })
                    }
                    placeholder="/images/groundnut-oil.jpg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D9CEBC] bg-white text-xs font-semibold cursor-pointer hover:bg-[#FFF9F0] shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <Button type="button" variant="outline" onClick={() => setProductModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="forest" disabled={saveProductMutation.isPending}>
                  {saveProductMutation.isPending ? 'Saving...' : 'Save Product'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
