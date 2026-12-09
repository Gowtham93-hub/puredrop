import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Printer, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, Skeleton } from '../components/ui/card';
import { getErrorMessage } from '../services/api';
import { orderService } from '../services/order.service';
import { formatCurrency, formatDateTime } from '../utils/format';

const TRACKING_STEPS = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
] as const;

export function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => orderService.getOrderById(id!),
    enabled: Boolean(id),
  });

  const cancelMutation = useMutation({
    mutationFn: () => orderService.cancelOrder(id!, 'Cancelled by customer from order page'),
    onSuccess: () => {
      toast.success('Order cancelled and stock restored.');
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleDownloadInvoice = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const order = data?.order;
  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-[#76533A]">Order not found.</p>
      </div>
    );
  }

  const isCancellable = ['Pending', 'Confirmed', 'Processing'].includes(order.orderStatus);
  const currentStepIdx = TRACKING_STEPS.indexOf(order.orderStatus as (typeof TRACKING_STEPS)[number]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          to="/account"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#76533A] hover:text-[#243B2A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Orders
        </Link>

        <div className="flex gap-2.5">
          <Button variant="outline" size="sm" onClick={handleDownloadInvoice}>
            <Printer className="h-4 w-4" />
            Download / Print Invoice
          </Button>
          {isCancellable && (
            <Button
              variant="destructive"
              size="sm"
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              <XCircle className="h-4 w-4" />
              {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Order'}
            </Button>
          )}
        </div>
      </div>

      {/* Invoice / Header */}
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EAE0D0]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
              PUREDROP Traditional Oil Mill
            </p>
            <h1 className="font-display text-3xl font-bold text-[#243B2A] mt-1">
              Order {order.orderNumber}
            </h1>
            <p className="text-xs text-[#76533A] mt-1">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="gold">{order.orderStatus}</Badge>
            <Badge variant="outline" className="uppercase">
              {order.paymentMethod} • {order.paymentStatus}
            </Badge>
          </div>
        </div>

        {/* Tracking Timeline */}
        {currentStepIdx >= 0 && (
          <div className="py-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#76533A] mb-4">
              Order Progress
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
              {TRACKING_STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div
                    key={step}
                    className={`p-2.5 rounded-xl border text-center text-xs font-semibold ${
                      done
                        ? 'bg-[#596B36]/12 border-[#596B36] text-[#243B2A]'
                        : 'bg-[#FFF9F0] border-[#EAE0D0] text-[#76533A]/60'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 mx-auto mb-1 ${
                        done ? 'text-[#596B36]' : 'text-[#D5C8B5]'
                      }`}
                    />
                    {step}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Items with Immutable Snapshots */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#76533A] mb-3">
            Ordered Oils (Price Snapshot at Purchase)
          </h2>
          <div className="divide-y divide-[#F0E7D8] border border-[#EAE0D0] rounded-2xl overflow-hidden">
            {order.items.map((item, i) => (
              <div key={i} className="p-4 flex items-center justify-between gap-4 bg-white">
                <div>
                  <p className="font-bold text-sm text-[#243B2A]">
                    {item.productNameSnapshot}
                  </p>
                  <p className="text-xs text-[#76533A]">
                    Size: {item.bottleSize} • Qty: {item.quantity} • Rate:{' '}
                    {formatCurrency(item.pricePerLitreSnapshot)}/L ({formatCurrency(item.unitPriceSnapshot)}/bottle)
                  </p>
                </div>
                <span className="font-bold text-sm text-[#243B2A]">
                  {formatCurrency(item.totalPrice)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Address & Totals */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#EAE0D0]">
          <div className="space-y-1 text-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#76533A]">
              Delivery Address
            </h3>
            <p className="font-bold text-[#243B2A]">{order.addressSnapshot.name}</p>
            <p className="text-[#76533A]">
              {order.addressSnapshot.houseAddress}, {order.addressSnapshot.street}
            </p>
            <p className="text-[#76533A]">
              {order.addressSnapshot.city}, {order.addressSnapshot.state} -{' '}
              {order.addressSnapshot.pinCode}
            </p>
            <p className="text-[#76533A]">
              Phone: {order.addressSnapshot.phone} • {order.addressSnapshot.email}
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[#76533A]">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({order.couponCode})</span>
                <span>-{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#76533A]">
              <span>Delivery Fee</span>
              <span>
                {order.deliveryFee === 0 ? 'FREE' : formatCurrency(order.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between text-[#76533A]">
              <span>Tax (GST)</span>
              <span>{formatCurrency(order.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#243B2A] pt-2 border-t border-[#EAE0D0]">
              <span>Total Amount</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
