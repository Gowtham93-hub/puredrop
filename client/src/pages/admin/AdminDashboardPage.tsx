import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  IndianRupee,
  PackageCheck,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/badge';
import { Card, Skeleton } from '../../components/ui/card';
import { adminService } from '../../services/admin.service';
import { Order, Product } from '../../types';
import { formatCurrency, formatDate } from '../../utils/format';

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const metrics = data?.metrics || {
    totalRevenue: 0,
    todaySales: 0,
    todayOrders: 0,
    totalOrders: 0,
    pendingOrders: 0,
    totalCustomers: 0,
  };

  const salesChart: Array<{ date: string; revenue: number; orders: number }> =
    data?.salesChart || [];
  const maxChartRev = Math.max(1, ...salesChart.map((d) => d.revenue));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#243B2A]">Mill Overview</h2>
        <p className="text-sm text-[#76533A]">
          Real-time sales, inventory alerts, and recent orders.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#76533A]">
            <span>Total Revenue</span>
            <IndianRupee className="h-4 w-4 text-[#596B36]" />
          </div>
          <p className="text-2xl font-bold text-[#243B2A]">
            {formatCurrency(metrics.totalRevenue)}
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#76533A]">
            <span>Today&apos;s Sales</span>
            <TrendingUp className="h-4 w-4 text-[#D5A449]" />
          </div>
          <p className="text-2xl font-bold text-[#243B2A]">
            {formatCurrency(metrics.todaySales)}
          </p>
          <p className="text-xs text-[#76533A]">{metrics.todayOrders} orders today</p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#76533A]">
            <span>Total Orders</span>
            <ShoppingCart className="h-4 w-4 text-[#596B36]" />
          </div>
          <p className="text-2xl font-bold text-[#243B2A]">{metrics.totalOrders}</p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#76533A]">
            <span>Pending Orders</span>
            <PackageCheck className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-[#243B2A]">{metrics.pendingOrders}</p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#76533A]">
            <span>Total Customers</span>
            <Users className="h-4 w-4 text-[#596B36]" />
          </div>
          <p className="text-2xl font-bold text-[#243B2A]">{metrics.totalCustomers}</p>
        </Card>
      </div>

      {/* Chart + Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-[#243B2A]">
              Sales Chart (Last 14 Days)
            </h3>
            <Link to="/admin/reports" className="text-xs font-semibold text-[#596B36] hover:underline">
              Full Reports →
            </Link>
          </div>
          {salesChart.length === 0 ? (
            <p className="text-sm text-[#76533A] py-12 text-center">
              No completed sales data in the last 14 days yet.
            </p>
          ) : (
            <div className="h-52 flex items-end gap-2 pt-4">
              {salesChart.map((bar) => {
                const heightPct = Math.max(8, Math.round((bar.revenue / maxChartRev) * 100));
                return (
                  <div
                    key={bar.date}
                    className="flex-1 flex flex-col items-center gap-1.5 group"
                  >
                    <div className="w-full bg-[#F4ECE0] rounded-t-lg h-40 flex items-end overflow-hidden">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full bg-[#596B36] group-hover:bg-[#D5A449] transition-colors rounded-t-lg"
                        title={`${bar.date}: ${formatCurrency(bar.revenue)} (${bar.orders} orders)`}
                      />
                    </div>
                    <span className="text-[10px] text-[#76533A] truncate max-w-full">
                      {bar.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 p-6 space-y-4">
          <h3 className="font-display text-xl font-bold text-[#243B2A]">Best-Selling Oils</h3>
          {!data?.bestSellingOils?.length ? (
            <p className="text-sm text-[#76533A] py-8 text-center">No sales recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {data.bestSellingOils.map(
                (oil: { _id: string; name: string; totalLitres: number; revenue: number }) => (
                  <div
                    key={oil._id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#FFF9F0] border border-[#EAE0D0]"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#243B2A]">{oil.name}</p>
                      <p className="text-xs text-[#76533A]">
                        {oil.totalLitres.toFixed(1)} Litres sold
                      </p>
                    </div>
                    <span className="font-bold text-sm text-[#596B36]">
                      {formatCurrency(oil.revenue)}
                    </span>
                  </div>
                )
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Low Stock + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-[#243B2A] flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Low-Stock Alerts
            </h3>
            <Link to="/admin/inventory" className="text-xs font-semibold text-[#596B36] hover:underline">
              Manage Stock →
            </Link>
          </div>
          {!data?.lowStockProducts?.length ? (
            <p className="text-sm text-emerald-700 bg-emerald-50 p-4 rounded-xl">
              All oils are well stocked above their threshold.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.lowStockProducts.map((prod: Product) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200"
                >
                  <span className="font-semibold text-sm text-[#243B2A]">{prod.name}</span>
                  <Badge variant="warning">{prod.stockLitres.toFixed(1)} L left</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-[#243B2A]">Recent Orders</h3>
            <Link to="/admin/orders" className="text-xs font-semibold text-[#596B36] hover:underline">
              All Orders →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#76533A] border-b border-[#EAE0D0]">
                  <th className="pb-2">Order</th>
                  <th className="pb-2">Customer</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7D8]">
                {(data?.recentOrders || []).map((order: Order) => (
                  <tr key={order._id}>
                    <td className="py-2.5 font-semibold text-[#243B2A]">
                      {order.orderNumber}
                      <span className="block text-[11px] font-normal text-[#76533A]">
                        {formatDate(order.createdAt)}
                      </span>
                    </td>
                    <td className="py-2.5 text-[#76533A]">{order.addressSnapshot.name}</td>
                    <td className="py-2.5">
                      <Badge variant="gold">{order.orderStatus}</Badge>
                    </td>
                    <td className="py-2.5 text-right font-bold text-[#243B2A]">
                      {formatCurrency(order.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
