import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, FileText, ShoppingBag } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, Skeleton } from '../components/ui/card';
import { orderService } from '../services/order.service';
import { formatCurrency } from '../utils/format';

export function OrderSuccessPage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => orderService.getOrderById(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const order = data?.order;

  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <Card className="p-8 text-center space-y-6">
        <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-4xl font-bold text-[#243B2A]">
            Thank You for Your Order!
          </h1>
          <p className="text-sm text-[#76533A]">
            Your traditional oil batch is being prepared at our mill.
          </p>
        </div>

        {order && (
          <div className="rounded-2xl bg-[#FFF9F0] border border-[#EAE0D0] p-5 text-left space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#76533A]">Order Number</span>
              <span className="font-bold text-[#243B2A]">{order.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#76533A]">Order Status</span>
              <span className="font-semibold text-[#596B36]">{order.orderStatus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#76533A]">Payment</span>
              <span className="font-semibold uppercase">
                {order.paymentMethod} ({order.paymentStatus})
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#EAE0D0]">
              <span className="font-bold text-[#243B2A]">Total Amount</span>
              <span className="font-bold text-[#243B2A]">
                {formatCurrency(order.totalAmount)}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {order && (
            <Link to={`/orders/${order._id}`}>
              <Button variant="forest">
                <FileText className="h-4 w-4" />
                Track Order & Invoice
              </Button>
            </Link>
          )}
          <Link to="/shop">
            <Button variant="outline">
              <ShoppingBag className="h-4 w-4" />
              Continue Shopping
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
