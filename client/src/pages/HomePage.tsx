import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Droplets,
  Leaf,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sprout,
  Star,
  Truck,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ProductCard } from '../components/common/ProductCard';
import { Button } from '../components/ui/button';
import { Card, Skeleton } from '../components/ui/card';
import { Input, Textarea } from '../components/ui/input';
import { productService } from '../services/product.service';

const EXTRACTION_STEPS = [
  {
    step: '01',
    title: 'Single-Origin Seed Selection',
    description:
      'We source mature groundnuts, copra, castor seeds, and sesame directly from trusted Tamil Nadu and regional farms.',
    icon: Sprout,
  },
  {
    step: '02',
    title: 'Natural Sun Drying',
    description:
      'Seeds and copra are sun-dried on clean drying yards to reduce moisture naturally without artificial dryers or sulphur.',
    icon: Leaf,
  },
  {
    step: '03',
    title: 'Slow Wooden Chekku Pressing',
    description:
      'Oil is pressed slowly at ambient temperature in traditional Vaagai wood mills, preserving natural aroma and flavour.',
    icon: Droplets,
  },
  {
    step: '04',
    title: 'Natural Settling & Bottling',
    description:
      'Freshly pressed oil rests in food-grade stainless tanks for natural sediment settling before being bottled to order.',
    icon: ShieldCheck,
  },
];

const TESTIMONIALS = [
  {
    name: 'Meenakshi Sundaram',
    city: 'Chennai',
    quote:
      'The aroma of PUREDROP Groundnut Oil takes me straight back to my grandmother’s kitchen. You can smell the roasted peanuts as soon as the bottle opens.',
    oil: 'Groundnut Oil • 5 litres',
  },
  {
    name: 'Karthik Narayanan',
    city: 'Bengaluru',
    quote:
      'Clean, transparent pricing per litre and leak-proof delivery. Their Coconut Oil is crystal clear and genuinely fresh.',
    oil: 'Coconut Oil • 2 litres',
  },
  {
    name: 'Ananya Deshmukh',
    city: 'Pune',
    quote:
      'We switched to PUREDROP Sesame Oil for our daily cooking and pickles. Rich flavour and zero chemical aftertaste.',
    oil: 'Sesame Oil • 1 litre',
  },
];

const FAQS = [
  {
    q: 'How is PUREDROP oil extracted?',
    a: 'All our oils are extracted slowly in traditional wooden chekkus (wood-pressed mills) at ambient temperatures without hexane, chemical solvents, or bleaching agents.',
  },
  {
    q: 'Why do bottle sizes scale directly with the per-litre price?',
    a: 'We believe in honest, transparent pricing. Every bottle size (250 ml, 500 ml, 1 litre, 2 litres, and 5 litres) is calculated directly from the current per-litre mill price.',
  },
  {
    q: 'Why does natural coconut oil solidify in cooler weather?',
    a: 'Unrefined coconut oil naturally solidifies below 24°C. Simply place the bottle in a bowl of warm water for a few minutes to return it to a clear liquid.',
  },
  {
    q: 'How quickly do you dispatch orders?',
    a: 'Orders are freshly packed at our mill and dispatched within 24–48 hours. Orders above ₹999 qualify for free delivery.',
  },
];

export function HomePage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['featured-products'],
    queryFn: () => productService.list({ limit: 4, sort: 'popularity' }),
  });

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    toast.success('Subscribed to PUREDROP mill batch updates!');
    setNewsletterEmail('');
  };

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      toast.error('Please fill in all contact fields.');
      return;
    }
    toast.success('Thank you for reaching out! Our mill team will reply within 24 hours.');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative bg-transparent text-[#243B2A] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6 rounded-3xl bg-white/55 backdrop-blur-md border border-white/60 p-7 sm:p-9 shadow-[0_8px_32px_rgba(36,59,42,0.12)]"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#243B2A]/10 border border-[#596B36]/30 text-xs font-semibold tracking-wider uppercase text-[#243B2A]">
              <Droplets className="h-3.5 w-3.5 text-[#596B36]" />
              Pure Oils. Traditional Roots. Healthy Living.
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight text-[#243B2A]">
              Nature&apos;s Goodness, Bottled with Tradition.
            </h1>

            <p className="text-base sm:text-lg text-[#243B2A]/85 max-w-xl leading-relaxed">
              Discover authentic traditional oils, thoughtfully prepared and delivered fresh to your
              home. Small-batch Groundnut, Coconut, Castor, and Sesame oils pressed in wooden
              chekkus.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/shop">
                <Button variant="forest" size="lg">
                  Shop Now
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#featured-oils">
                <Button
                  variant="outline"
                  size="lg"
                  className="bg-white/70 text-[#243B2A] border-[#243B2A]/25 hover:bg-white"
                >
                  Explore Our Oils
                </Button>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#243B2A]/15 max-w-lg">
              <div>
                <p className="font-display text-2xl font-bold text-[#596B36]">100%</p>
                <p className="text-xs text-[#76533A]">Wood-Pressed</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#596B36]">5 Sizes</p>
                <p className="text-xs text-[#76533A]">250 ml to 5 Litres</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#596B36]">24–48h</p>
                <p className="text-xs text-[#76533A]">Fresh Mill Dispatch</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 flex flex-col lg:items-end justify-end space-y-4"
          >
            {/* Compact Glassmorphic Live Mill Rates Card */}
            <div className="w-full max-w-md rounded-3xl bg-white/60 backdrop-blur-md border border-white/60 p-5 sm:p-6 shadow-[0_8px_32px_rgba(36,59,42,0.12)] space-y-4">
              <div className="flex items-center justify-between border-b border-[#243B2A]/10 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#596B36]">
                    Pollachi Heritage Mill
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#243B2A]">
                    Today&apos;s Fresh Mill Rates
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-600/15 text-emerald-800 text-[11px] font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Fresh Batch
                </span>
              </div>

              <div className="space-y-2.5">
                {(data?.products || []).slice(0, 4).map((oil) => (
                  <Link
                    key={oil.id}
                    to={`/products/${oil.slug}`}
                    className="flex items-center justify-between p-2.5 rounded-2xl bg-white/55 hover:bg-white/85 border border-white/60 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={oil.images[0] || '/images/groundnut-oil.jpg'}
                        alt={oil.name}
                        className="h-10 w-10 rounded-xl object-cover shadow-xs"
                      />
                      <div>
                        <p className="text-sm font-bold text-[#243B2A] group-hover:text-[#596B36] transition-colors">
                          {oil.name}
                        </p>
                        <p className="text-[11px] text-[#76533A]">
                          250 ml – 5 L • Wood-Pressed
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#243B2A]">₹{oil.pricePerLitre}/L</p>
                      <span className="text-[11px] font-semibold text-[#596B36] group-hover:underline">
                        Select →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Floating Glass Offer Pill */}
            <div className="w-full max-w-md rounded-2xl bg-white/60 backdrop-blur-md border border-white/60 px-5 py-3.5 shadow-[0_8px_32px_rgba(36,59,42,0.10)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-[#D5A449]/25 text-[#76533A] flex items-center justify-center shrink-0">
                  <Truck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#243B2A]">Free Delivery Above ₹999</p>
                  <p className="text-[11px] text-[#76533A]">Use code PURE10 for 10% off</p>
                </div>
              </div>
              <Link
                to="/shop"
                className="text-xs font-bold text-[#596B36] hover:underline shrink-0"
              >
                View Catalogue →
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Oils */}
      <section id="featured-oils" className="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
              From Our Wooden Chekku
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#243B2A] mt-1">
              Our Signature Traditional Oils
            </h2>
          </div>
          <Link to="/shop">
            <Button variant="outline">
              View All Oils
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="p-4 space-y-4">
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-10 w-full" />
              </Card>
            ))}
          </div>
        ) : isError ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-sm text-[#76533A]">Unable to load products right now.</p>
            <Button variant="outline" onClick={() => refetch()}>
              Try Again
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data?.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Why Choose Us */}
      <section className="py-16 bg-white/30 backdrop-blur-xs border-y border-white/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
              The PUREDROP Promise
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#243B2A] mt-1">
              Why Families Trust Our Mill
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Award,
                title: 'Unrefined & Unbleached',
                desc: 'Zero chemical solvents, zero mineral oil blending, and no artificial clarifying agents.',
              },
              {
                icon: Droplets,
                title: 'Cold-Pressed in Wood',
                desc: 'Slow extraction keeps temperatures low so natural aroma and taste stay intact.',
              },
              {
                icon: CheckCircle2,
                title: 'Honest Per-Litre Pricing',
                desc: 'Every bottle size from 250 ml to 5 litres is priced proportionally to our per-litre rate.',
              },
              {
                icon: Truck,
                title: 'Mill-Direct Freshness',
                desc: 'Packed in tamper-evident, leak-proof bottles and dispatched directly from our Pollachi mill.',
              },
            ].map((item) => (
              <Card key={item.title} className="p-6 bg-[#FFF9F0]/60 space-y-3">
                <div className="h-11 w-11 rounded-xl bg-[#596B36]/12 text-[#596B36] flex items-center justify-center">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#243B2A]">{item.title}</h3>
                <p className="text-sm text-[#76533A] leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Traditional Extraction Process */}
      <section id="extraction" className="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
            Crafted Without Shortcuts
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#243B2A] mt-1">
            Traditional Extraction Process
          </h2>
          <p className="text-sm sm:text-base text-[#76533A] mt-2">
            From farm-sourced seeds to your kitchen shelf, every step respects time-honored Indian
            milling traditions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {EXTRACTION_STEPS.map((s) => (
            <Card key={s.step} className="p-6 relative overflow-hidden">
              <span className="font-display text-5xl font-bold text-[#D5A449]/25 absolute top-3 right-4">
                {s.step}
              </span>
              <div className="h-11 w-11 rounded-xl bg-[#243B2A] text-[#D5A449] flex items-center justify-center mb-4">
                <s.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#243B2A] mb-2">{s.title}</h3>
              <p className="text-sm text-[#76533A] leading-relaxed">{s.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Quality & Purity Banner */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card className="p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
              Quality &amp; Purity Information
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#243B2A]">
              Single-Batch Traceability &amp; Natural Sediment Settling
            </h2>
            <p className="text-sm sm:text-base text-[#76533A] leading-relaxed">
              Unlike industrial refined oils that undergo high-heat solvent extraction, PUREDROP
              oils are mechanically pressed and allowed to settle naturally. Minor natural cloudiness
              or fine seed sediment at the bottom of a bottle is a normal hallmark of unrefined
              wooden-mill oil.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {[
              { label: 'Chemical Solvents', value: '0% Added' },
              { label: 'Artificial Fragrance', value: 'None' },
              { label: 'Batch Size', value: 'Small & Fresh' },
              { label: 'Packaging', value: 'Food-Grade Sealed' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/50 backdrop-blur-sm border border-white/60 p-4"
              >
                <p className="text-xs text-[#596B36] font-semibold uppercase tracking-wider">
                  {stat.label}
                </p>
                <p className="font-display text-2xl font-bold text-[#243B2A] mt-1">{stat.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Customer Reviews & Testimonials */}
      <section className="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
            Customer Stories
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#243B2A] mt-1">
            Loved in Kitchens Across India
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <Card key={t.name} className="p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex gap-1 text-[#D5A449]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-4 w-4 fill-[#D5A449]" />
                  ))}
                </div>
                <p className="text-sm text-[#243B2A] leading-relaxed italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="pt-3 border-t border-[#F0E7D8]">
                <p className="font-semibold text-sm text-[#243B2A]">{t.name}</p>
                <p className="text-xs text-[#76533A]">
                  {t.city} • {t.oil}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 bg-white/30 backdrop-blur-xs border-y border-white/40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
              Common Questions
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#243B2A] mt-1">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-white/55 bg-white/65 backdrop-blur-md shadow-[0_4px_20px_-4px_rgba(36,59,42,0.08)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-[#243B2A] cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#76533A] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#76533A] leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Newsletter + Contact Section */}
      <section id="contact" className="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Newsletter & Mill Info */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-6 bg-[#243B2A] text-[#FFF9F0] space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-[#D5A449]">
                Mill Dispatch Updates
              </span>
              <h3 className="font-display text-2xl font-bold">
                Subscribe to Our Newsletter
              </h3>
              <p className="text-sm text-[#FFF9F0]/80">
                Receive fresh batch schedules, seasonal oil announcements, and mill-direct offers.
              </p>
              <form onSubmit={handleNewsletter} className="flex gap-2">
                <Input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="bg-white text-[#243B2A]"
                />
                <Button type="submit" variant="gold">
                  Join
                </Button>
              </form>
            </Card>

            <Card className="p-6 space-y-4">
              <h3 className="font-display text-2xl font-bold text-[#243B2A]">
                PUREDROP Mill & Store
              </h3>
              <div className="space-y-3 text-sm text-[#76533A]">
                <p className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-[#596B36] shrink-0 mt-0.5" />
                  <span>42 Chekku Mill Road, Pollachi, Coimbatore, Tamil Nadu 642001</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-[#596B36] shrink-0" />
                  <span>+91 98765 43210</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-[#596B36] shrink-0" />
                  <span>care@puredrop.in</span>
                </p>
              </div>
            </Card>
          </div>

          {/* Contact Form */}
          <Card className="lg:col-span-7 p-6 sm:p-8 space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
                Get in Touch
              </span>
              <h3 className="font-display text-3xl font-bold text-[#243B2A] mt-1">
                Have a Question About Bulk or Home Orders?
              </h3>
            </div>
            <form onSubmit={handleContact} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#243B2A]">Your Name</label>
                  <Input
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    placeholder="e.g. Priya Raman"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#243B2A]">Email Address</label>
                  <Input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#243B2A]">Message</label>
                <Textarea
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  placeholder="Tell us what you need..."
                  rows={4}
                />
              </div>
              <Button type="submit" variant="forest">
                Send Message
              </Button>
            </form>
          </Card>
        </div>
      </section>
    </div>
  );
}
