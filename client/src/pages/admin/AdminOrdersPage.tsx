import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Printer, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, Skeleton } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { useDebounce } from '../../hooks/useDebounce';
import { adminService } from '../../services/admin.service';
import { getErrorMessage } from '../../services/api';
import { ORDER_STATUSES, Order, OrderStatus } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/format';

export function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', statusFilter, debouncedSearch],
    queryFn: () =>
      adminService.listOrders({
        status: statusFilter,
        search: debouncedSearch || undefined,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ orderId, orderStatus }: { orderId: string; orderStatus: OrderStatus }) =>
      adminService.updateOrderStatus(orderId, { orderStatus }),
    onSuccess: (updated) => {
      toast.success(`Order ${updated.orderNumber} updated to ${updated.orderStatus}`);
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      if (selectedOrder && selectedOrder._id === updated._id) {
        setSelectedOrder(updated);
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#243B2A]">Order Management</h2>
        <p className="text-sm text-[#76533A]">
          Confirm, pack, ship, cancel, or process refunds on customer orders.
        </p>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#76533A]/60 absolute left-3.5 top-3" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer name, email, phone..."
            className="pl-10"
          />
        </div>

        <select
          aria-label="Filter by order status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#D9CEBC] bg-white px-3 text-sm"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </Card>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF5EC] text-left text-xs text-[#76533A] border-b border-[#EAE0D0]">
                <tr>
                  <th className="p-4">Order #</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Items</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7D8]">
                {(data?.orders || []).map((order) => (
                  <tr key={order._id} className="hover:bg-[#FFF9F0]/60">
                    <td className="p-4 font-bold text-[#243B2A]">
                      {order.orderNumber}
                      <span className="block text-[11px] font-normal text-[#76533A]">
                        {formatDateTime(order.createdAt)}
                      </span>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-[#243B2A]">{order.addressSnapshot.name}</p>
                      <p className="text-xs text-[#76533A]">{order.addressSnapshot.phone}</p>
                    </td>
                    <td className="p-4 text-xs text-[#76533A]">
                      {order.items.map((i, idx) => (
                        <div key={idx}>
                          {i.productNameSnapshot} ({i.bottleSize}) × {i.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="p-4">
                      <Badge variant="outline" className="uppercase">
                        {order.paymentMethod} • {order.paymentStatus}
                      </Badge>
                    </td>
                    <td className="p-4 font-bold text-[#243B2A]">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="p-4">
                      <select
                        aria-label={`Change status for ${order.orderNumber}`}
                        value={order.orderStatus}
                        onChange={(e) =>
                          statusMutation.mutate({
                            orderId: order._id,
                            orderStatus: e.target.value as OrderStatus,
                          })
                        }
                        className="h-9 rounded-lg border border-[#D9CEBC] bg-white px-2 text-xs font-semibold text-[#243B2A]"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-4 text-right space-x-2 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedOrder(order)}
                      >
                        Details
                      </Button>
                      <Link to={`/orders/${order._id}`}>
                        <Button size="sm" variant="ghost">
                          <Printer className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#243B2A]">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#76533A]">
                  {formatDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <Badge variant="gold">{selectedOrder.orderStatus}</Badge>
            </div>

            <div className="text-sm space-y-1 bg-[#FFF9F0] p-3.5 rounded-xl border border-[#EAE0D0]">
              <p className="font-bold text-[#243B2A]">{selectedOrder.addressSnapshot.name}</p>
              <p className="text-[#76533A]">
                {selectedOrder.addressSnapshot.houseAddress}, {selectedOrder.addressSnapshot.street}
              </p>
              <p className="text-[#76533A]">
                {selectedOrder.addressSnapshot.city}, {selectedOrder.addressSnapshot.state} -{' '}
                {selectedOrder.addressSnapshot.pinCode}
              </p>
              <p className="text-xs text-[#76533A]">
                Phone: {selectedOrder.addressSnapshot.phone} • {selectedOrder.addressSnapshot.email}
              </p>
              {selectedOrder.addressSnapshot.deliveryInstructions && (
                <p className="text-xs text-[#596B36] pt-1">
                  Note: {selectedOrder.addressSnapshot.deliveryInstructions}
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-sm">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.productNameSnapshot} ({item.bottleSize}) × {item.quantity}
                  </span>
                  <span className="font-semibold">{formatCurrency(item.totalPrice)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold text-base pt-2 border-t border-[#EAE0D0]">
                <span>Total</span>
                <span>{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSelectedOrder(null)}>
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
