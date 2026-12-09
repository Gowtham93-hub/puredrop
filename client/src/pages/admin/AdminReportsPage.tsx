import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, Skeleton } from '../../components/ui/card';
import { adminService } from '../../services/admin.service';
import { formatCurrency } from '../../utils/format';

export function AdminReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: adminService.getReports,
  });

  if (isLoading) {
    return <Skeleton className="h-72 w-full" />;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#243B2A]">
            Sales Reports & Analytics
          </h2>
          <p className="text-sm text-[#76533A]">
            Revenue breakdown by period, oil variety, bottle size, and order status.
          </p>
        </div>
        <a href="/api/admin/reports/export-csv" download>
          <Button variant="forest">
            <Download className="h-4 w-4" />
            Export Orders CSV
          </Button>
        </a>
      </div>

      {/* Period Revenue */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { label: 'Daily Revenue (Today)', item: data?.revenue?.daily },
          { label: 'Weekly Revenue (7 Days)', item: data?.revenue?.weekly },
          { label: 'Monthly Revenue (This Month)', item: data?.revenue?.monthly },
        ].map((card) => (
          <Card key={card.label} className="p-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#76533A]">
              {card.label}
            </p>
            <p className="text-3xl font-bold text-[#243B2A]">
              {formatCurrency(card.item?.revenue || 0)}
            </p>
            <p className="text-xs text-[#596B36] font-medium">
              {card.item?.orders || 0} orders
            </p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h3 className="font-display text-2xl font-bold text-[#243B2A]">Sales by Oil Product</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[#76533A] border-b border-[#EAE0D0]">
                <th className="pb-2">Product</th>
                <th className="pb-2">Units</th>
                <th className="pb-2">Litres</th>
                <th className="pb-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E7D8]">
              {(data?.productSales || []).map((p: any) => (
                <tr key={p._id}>
                  <td className="py-2.5 font-semibold">{p._id}</td>
                  <td className="py-2.5">{p.unitsSold}</td>
                  <td className="py-2.5">{p.litresSold.toFixed(1)} L</td>
                  <td className="py-2.5 text-right font-bold text-[#596B36]">
                    {formatCurrency(p.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-display text-2xl font-bold text-[#243B2A]">
            Sales by Bottle Size
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[#76533A] border-b border-[#EAE0D0]">
                <th className="pb-2">Bottle Size</th>
                <th className="pb-2">Bottles Sold</th>
                <th className="pb-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E7D8]">
              {(data?.sizeSales || []).map((s: any) => (
                <tr key={s._id}>
                  <td className="py-2.5 font-semibold">{s._id}</td>
                  <td className="py-2.5">{s.unitsSold}</td>
                  <td className="py-2.5 text-right font-bold text-[#596B36]">
                    {formatCurrency(s.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
