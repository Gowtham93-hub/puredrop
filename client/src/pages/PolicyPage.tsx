import { useParams } from 'react-router-dom';
import { Card } from '../components/ui/card';

const POLICIES: Record<string, { title: string; body: string[] }> = {
  shipping: {
    title: 'Shipping & Delivery Policy',
    body: [
      'All PUREDROP oils are freshly packed at our Pollachi oil mill and dispatched within 24–48 business hours.',
      'Orders above the free shipping threshold qualify for complimentary standard delivery across India.',
      'Every bottle is sealed with a tamper-evident cap and cushioned in leak-proof packaging.',
    ],
  },
  refunds: {
    title: 'Cancellation & Refund Policy',
    body: [
      'Orders in Pending, Confirmed, or Processing status can be cancelled directly from your Account > Orders page, and stock is restored immediately.',
      'For prepaid online orders cancelled before dispatch, refunds are initiated automatically to the original payment method.',
      'If a bottle arrives damaged or leaking, please contact care@puredrop.in within 48 hours of delivery with photos for a prompt replacement or refund.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'PUREDROP collects only the contact, delivery, and order information needed to fulfill your purchases and send order updates.',
      'Authentication sessions use secure HTTP-only cookies. Payment card and UPI details are processed securely by Razorpay and never stored on our servers.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'All bottle prices are dynamically calculated from the current per-litre rate at the time of checkout.',
      'Once an order is placed, its item prices are locked as an immutable snapshot on your invoice.',
    ],
  },
};

export function PolicyPage() {
  const { type } = useParams<{ type: string }>();
  const policy = POLICIES[type || 'shipping'] || POLICIES.shipping;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Card className="p-8 space-y-5">
        <h1 className="font-display text-4xl font-bold text-[#243B2A]">{policy.title}</h1>
        <div className="space-y-4 text-sm sm:text-base text-[#76533A] leading-relaxed">
          {policy.body.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
      </Card>
    </div>
  );
}
