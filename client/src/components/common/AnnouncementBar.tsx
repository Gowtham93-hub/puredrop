import { useQuery } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { productService } from '../../services/product.service';

export function AnnouncementBar() {
  const { data: settings } = useQuery({
    queryKey: ['store-settings'],
    queryFn: productService.getStoreSettings,
    staleTime: 5 * 60 * 1000,
  });

  const text =
    settings?.announcementText ||
    'Freshly cold-pressed in small batches • Free delivery on orders above ₹999 • Use code PURE10 for 10% off';

  return (
    <div className="bg-[#243B2A] text-[#FFF9F0] text-xs py-2 px-4 text-center border-b border-[#D5A449]/20">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 font-medium tracking-wide">
        <Sparkles className="h-3.5 w-3.5 text-[#D5A449] shrink-0" />
        <span>{text}</span>
      </div>
    </div>
  );
}
