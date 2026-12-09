import { Menu, Search, ShoppingBag, ShieldCheck, User, X } from 'lucide-react';
import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { Logo } from './Logo';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#596B36] font-semibold' : 'text-[#243B2A]/80 hover:text-[#596B36]'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FFF9F0]/75 backdrop-blur-md border-b border-white/50 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="lg:hidden p-2 rounded-lg text-[#243B2A] hover:bg-[#F4ECE0]"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Logo />
        </div>

        <nav className="hidden lg:flex items-center gap-7">
          <NavLink to="/" className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop Oils
          </NavLink>
          <a
            href="/#extraction"
            className="text-sm font-medium text-[#243B2A]/80 hover:text-[#596B36] transition-colors"
          >
            Our Mill
          </a>
          <a
            href="/#faq"
            className="text-sm font-medium text-[#243B2A]/80 hover:text-[#596B36] transition-colors"
          >
            FAQ
          </a>
          <a
            href="/#contact"
            className="text-sm font-medium text-[#243B2A]/80 hover:text-[#596B36] transition-colors"
          >
            Contact
          </a>
        </nav>

        <form onSubmit={handleSearch} className="hidden md:flex items-center relative w-64">
          <Search className="h-4 w-4 text-[#76533A]/60 absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pure oils..."
            aria-label="Search oils"
            className="w-full h-9 pl-9 pr-3 rounded-full bg-white border border-[#E2D6C3] text-sm text-[#243B2A] placeholder:text-[#76533A]/50 focus:outline-none focus:ring-2 focus:ring-[#596B36]"
          />
        </form>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#243B2A] text-[#FFF9F0] text-xs font-semibold hover:bg-[#1A2C1F] transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#D5A449]" />
              Admin
            </Link>
          )}

          {isAuthenticated ? (
            <div className="relative group">
              <Link
                to="/account"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-[#F4ECE0] text-sm font-medium text-[#243B2A] transition-colors"
                aria-label="My Account"
              >
                <User className="h-4 w-4 text-[#596B36]" />
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {user?.name.split(' ')[0]}
                </span>
              </Link>
              <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white border border-[#EAE0D0] shadow-lg py-1.5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150">
                <Link
                  to="/account"
                  className="block px-4 py-2 text-sm text-[#243B2A] hover:bg-[#FFF9F0]"
                >
                  My Profile & Orders
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="block px-4 py-2 text-sm text-[#596B36] font-medium hover:bg-[#FFF9F0]"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => logout()}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-[#F4ECE0] text-sm font-medium text-[#243B2A] transition-colors"
            >
              <User className="h-4 w-4 text-[#596B36]" />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}

          <button
            type="button"
            onClick={openDrawer}
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#596B36] text-white text-sm font-semibold hover:bg-[#4A5A2C] transition-colors cursor-pointer"
            aria-label="Open shopping cart"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-[#D5A449] text-[#243B2A] text-xs font-bold">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#EAE0D0] bg-[#FFF9F0] px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="h-4 w-4 text-[#76533A]/60 absolute left-3 top-3" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pure oils..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#E2D6C3] text-sm"
            />
          </form>
          <div className="flex flex-col gap-2 pt-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-[#F4ECE0]"
            >
              Home
            </Link>
            <Link
              to="/shop"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-[#F4ECE0]"
            >
              Shop Oils
            </Link>
            <Link
              to="/cart"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-[#F4ECE0]"
            >
              Shopping Cart ({itemCount})
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-[#596B36] hover:bg-[#F4ECE0]"
              >
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
