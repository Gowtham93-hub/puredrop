import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle, Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, Skeleton } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { useDebounce } from '../../hooks/useDebounce';
import { adminService } from '../../services/admin.service';
import { getErrorMessage } from '../../services/api';
import { Order } from '../../types';
import { formatCurrency, formatDate } from '../../utils/format';

export function AdminCustomersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const { data: customers, isLoading } = useQuery({
    queryKey: ['admin-customers', debouncedSearch],
    queryFn: () => adminService.listCustomers(debouncedSearch || undefined),
  });

  const { data: customerDetail } = useQuery({
    queryKey: ['admin-customer-detail', selectedCustomerId],
    queryFn: () => adminService.getCustomerDetails(selectedCustomerId!),
    enabled: Boolean(selectedCustomerId),
  });

  const restrictMutation = useMutation({
    mutationFn: ({ id, isRestricted }: { id: string; isRestricted: boolean }) =>
      adminService.restrictCustomer(id, isRestricted),
    onSuccess: () => {
      toast.success('Customer status updated');
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#243B2A]">Customer Management</h2>
        <p className="text-sm text-[#76533A]">
          Search registered customers, inspect order history, or restrict abusive accounts.
        </p>
      </div>

      <Card className="p-4">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#76533A]/60 absolute left-3.5 top-3" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="pl-10"
          />
        </div>
      </Card>

      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF5EC] text-left text-xs text-[#76533A] border-b border-[#EAE0D0]">
                <tr>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Orders</th>
                  <th className="p-4">Total Spent</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7D8]">
                {(customers || []).map((c: any) => (
                  <tr key={c.id} className="hover:bg-[#FFF9F0]/60">
                    <td className="p-4">
                      <p className="font-semibold text-[#243B2A]">{c.name}</p>
                      <p className="text-xs text-[#76533A]">{c.email}</p>
                    </td>
                    <td className="p-4 text-[#76533A]">{c.phone}</td>
                    <td className="p-4 font-semibold">{c.orderCount}</td>
                    <td className="p-4 font-bold text-[#596B36]">
                      {formatCurrency(c.totalSpent)}
                    </td>
                    <td className="p-4">
                      <Badge variant={c.isRestricted ? 'danger' : 'success'}>
                        {c.isRestricted ? 'Restricted' : 'Active'}
                      </Badge>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedCustomerId(c.id)}
                      >
                        History
                      </Button>
                      <Button
                        size="sm"
                        variant={c.isRestricted ? 'default' : 'destructive'}
                        onClick={() =>
                          restrictMutation.mutate({
                            id: c.id,
                            isRestricted: !c.isRestricted,
                          })
                        }
                      >
                        {c.isRestricted ? (
                          <>
                            <CheckCircle className="h-3.5 w-3.5" /> Restore
                          </>
                        ) : (
                          <>
                            <Ban className="h-3.5 w-3.5" /> Restrict
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selectedCustomerId && customerDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <h3 className="font-display text-2xl font-bold text-[#243B2A]">
              {customerDetail.customer.name} — Order History
            </h3>
            {customerDetail.orders.length === 0 ? (
              <p className="text-sm text-[#76533A]">No orders placed yet.</p>
            ) : (
              <div className="space-y-3">
                {customerDetail.orders.map((o: Order) => (
                  <div
                    key={o._id}
                    className="p-3 rounded-xl bg-[#FFF9F0] border border-[#EAE0D0] flex justify-between text-sm"
                  >
                    <div>
                      <p className="font-bold text-[#243B2A]">{o.orderNumber}</p>
                      <p className="text-xs text-[#76533A]">
                        {formatDate(o.createdAt)} • {o.orderStatus}
                      </p>
                    </div>
                    <span className="font-bold">{formatCurrency(o.totalAmount)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSelectedCustomerId(null)}>
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
