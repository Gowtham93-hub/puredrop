import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Boxes, PlusCircle } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { adminService } from '../../services/admin.service';
import { getErrorMessage } from '../../services/api';
import { Product } from '../../types';
import { formatDateTime } from '../../utils/format';

export function AdminInventoryPage() {
  const queryClient = useQueryClient();
  const { data: productsData } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminService.listProducts(),
  });
  const { data: transactions } = useQuery({
    queryKey: ['admin-inventory-tx'],
    queryFn: () => adminService.getInventoryTransactions(),
  });

  const [selectedProd, setSelectedProd] = useState<Product | null>(null);
  const [delta, setDelta] = useState('50');
  const [txType, setTxType] = useState<'restock' | 'manual_adjustment'>('restock');
  const [note, setNote] = useState('');

  const adjustMutation = useMutation({
    mutationFn: () =>
      adminService.adjustInventory(selectedProd!.id, {
        type: txType,
        litresDelta: Number(delta),
        note: note || 'Mill batch restock',
      }),
    onSuccess: () => {
      toast.success('Inventory updated');
      setSelectedProd(null);
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-inventory-tx'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#243B2A]">
          Inventory Management (Litres)
        </h2>
        <p className="text-sm text-[#76533A]">
          Stock is tracked in litres and automatically deducted by bottle volume on each order.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(productsData?.products || []).map((prod) => {
          const isLow = prod.stockLitres <= prod.lowStockThresholdLitres;
          return (
            <Card key={prod.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[#243B2A]">{prod.name}</h3>
                <Badge variant={isLow ? 'warning' : 'success'}>
                  {isLow ? 'Low Stock' : 'Healthy'}
                </Badge>
              </div>
              <div>
                <p className="text-3xl font-bold text-[#243B2A]">
                  {prod.stockLitres.toFixed(2)} <span className="text-sm font-normal">Litres</span>
                </p>
                <p className="text-xs text-[#76533A]">
                  Alert threshold: {prod.lowStockThresholdLitres} L
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => {
                  setSelectedProd(prod);
                  setDelta('50');
                  setTxType('restock');
                }}
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Adjust / Restock
              </Button>
            </Card>
          );
        })}
      </div>

      <Card className="p-6 space-y-4">
        <h3 className="font-display text-2xl font-bold text-[#243B2A] flex items-center gap-2">
          <Boxes className="h-5 w-5 text-[#596B36]" />
          Inventory Adjustment History
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[#76533A] border-b border-[#EAE0D0]">
                <th className="pb-2">Oil</th>
                <th className="pb-2">Type</th>
                <th className="pb-2">Change (L)</th>
                <th className="pb-2">Balance After</th>
                <th className="pb-2">Note</th>
                <th className="pb-2">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E7D8]">
              {(transactions || []).map((tx: any) => (
                <tr key={tx._id}>
                  <td className="py-2.5 font-semibold">{tx.product?.name || 'Oil'}</td>
                  <td className="py-2.5 uppercase text-xs font-medium">{tx.type}</td>
                  <td
                    className={`py-2.5 font-bold ${
                      tx.litresDelta >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {tx.litresDelta > 0 ? `+${tx.litresDelta}` : tx.litresDelta} L
                  </td>
                  <td className="py-2.5">{tx.balanceAfterLitres.toFixed(2)} L</td>
                  <td className="py-2.5 text-[#76533A]">{tx.note}</td>
                  <td className="py-2.5 text-xs text-[#76533A]">{formatDateTime(tx.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selectedProd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#243B2A]">
              Adjust Stock — {selectedProd.name}
            </h3>
            <p className="text-xs text-[#76533A]">
              Current Stock: <strong>{selectedProd.stockLitres.toFixed(2)} L</strong>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                adjustMutation.mutate();
              }}
              className="space-y-3"
            >
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as 'restock' | 'manual_adjustment')}
                className="h-10 w-full rounded-xl border border-[#D9CEBC] bg-white px-3 text-sm"
              >
                <option value="restock">Restock (New Mill Batch)</option>
                <option value="manual_adjustment">Manual Adjustment (+/-)</option>
              </select>
              <Input
                type="number"
                step="0.25"
                required
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                placeholder="Litres delta (e.g. 50 or -5)"
              />
              <Input
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (e.g. Morning Pollachi batch #14)"
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setSelectedProd(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="forest" disabled={adjustMutation.isPending}>
                  {adjustMutation.isPending ? 'Saving...' : 'Save Adjustment'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
