import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="bg-[#243B2A] text-[#FFF9F0] pt-16 pb-8 border-t border-[#D5A449]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          <div className="space-y-4">
            <Logo light />
            <p className="text-sm text-[#FFF9F0]/75 leading-relaxed">
              Pure Oils. Traditional Roots. Healthy Living. Authentic small-batch oils pressed
              slowly in wooden chekkus and delivered fresh from our mill to your kitchen.
            </p>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-[#D5A449] mb-4">Our Oils</h3>
            <ul className="space-y-2.5 text-sm text-[#FFF9F0]/80">
              <li>
                <Link to="/products/groundnut-oil" className="hover:text-[#D5A449] transition-colors">
                  Groundnut Oil
                </Link>
              </li>
              <li>
                <Link to="/products/coconut-oil" className="hover:text-[#D5A449] transition-colors">
                  Coconut Oil
                </Link>
              </li>
              <li>
                <Link to="/products/castor-oil" className="hover:text-[#D5A449] transition-colors">
                  Castor Oil
                </Link>
              </li>
              <li>
                <Link to="/products/sesame-oil" className="hover:text-[#D5A449] transition-colors">
                  Sesame Oil
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-[#D5A449] transition-colors">
                  View All Products
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-[#D5A449] mb-4">Policies</h3>
            <ul className="space-y-2.5 text-sm text-[#FFF9F0]/80">
              <li>
                <Link to="/policies/shipping" className="hover:text-[#D5A449] transition-colors">
                  Shipping & Delivery Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/refunds" className="hover:text-[#D5A449] transition-colors">
                  Cancellation & Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/privacy" className="hover:text-[#D5A449] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/terms" className="hover:text-[#D5A449] transition-colors">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-[#D5A449] mb-4">
              Visit Our Mill
            </h3>
            <ul className="space-y-3 text-sm text-[#FFF9F0]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#D5A449] shrink-0 mt-0.5" />
                <span>42 Chekku Mill Road, Pollachi, Coimbatore, Tamil Nadu 642001</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#D5A449] shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#D5A449] shrink-0" />
                <span>care@puredrop.in</span>
              </li>
            </ul>
            <div className="flex items-center gap-3 mt-5">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-medium hover:bg-[#D5A449] hover:text-[#243B2A] transition-colors"
              >
                Instagram
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-medium hover:bg-[#D5A449] hover:text-[#243B2A] transition-colors"
              >
                Facebook
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-medium hover:bg-[#D5A449] hover:text-[#243B2A] transition-colors"
              >
                YouTube
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FFF9F0]/60">
          <p>© {new Date().getFullYear()} PUREDROP Traditional Oil Mill. All rights reserved.</p>
          <p>Crafted with care • Freshly milled in small batches</p>
        </div>
      </div>
    </footer>
  );
}
