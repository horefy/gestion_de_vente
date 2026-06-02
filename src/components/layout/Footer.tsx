'use client';

import React from 'react';
import { useStore } from '@/store/useStore';
import { Separator } from '@/components/ui/separator';
import {
  Store,
  Facebook,
  Twitter,
  Instagram,
  Youtube,
  Mail,
  MapPin,
  Phone,
  CreditCard,
} from 'lucide-react';

const quickLinks = [
  { label: 'Home', page: 'home' as const },
  { label: 'All Products', page: 'search' as const, params: { q: '' } },
  { label: 'New Arrivals', page: 'search' as const, params: { q: '', sort: 'newest' } },
  { label: 'Best Sellers', page: 'search' as const, params: { q: '', sort: 'popular' } },
  { label: 'Deals', page: 'search' as const, params: { q: '', deals: 'true' } },
];

const customerService = [
  { label: 'Contact Us', page: 'home' as const, params: { section: 'contact' } },
  { label: 'FAQ', page: 'home' as const, params: { section: 'faq' } },
  { label: 'Shipping Info', page: 'home' as const, params: { section: 'shipping' } },
  { label: 'Returns & Refunds', page: 'home' as const, params: { section: 'returns' } },
  { label: 'Track Order', page: 'orders' as const },
];

const sellWithUs = [
  { label: 'Start Selling', page: 'seller-register' as const },
  { label: 'Seller Dashboard', page: 'seller-dashboard' as const },
  { label: 'Seller Guide', page: 'home' as const, params: { section: 'seller-guide' } },
  { label: 'Commission Rates', page: 'home' as const, params: { section: 'commission' } },
];

export default function Footer() {
  const { navigate } = useStore();

  const handleNav = (page: string, params?: Record<string, string>) => {
    navigate(page as any, params);
    window.scrollTo(0, 0);
  };

  return (
    <footer className="bg-gray-900 text-gray-300">
      {/* Newsletter / Promo Bar */}
      <div className="bg-emerald-600">
        <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-white">
            <Mail className="size-6 shrink-0" />
            <div>
              <p className="font-semibold text-sm">Subscribe to our Newsletter</p>
              <p className="text-emerald-100 text-xs">Get the latest deals and new arrivals</p>
            </div>
          </div>
          <div className="flex w-full sm:w-auto gap-2">
            <input
              type="email"
              placeholder="Enter your email"
              className="h-10 px-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder:text-emerald-200 text-sm focus:outline-none focus:ring-2 focus:ring-white/30 flex-1 sm:w-64"
            />
            <button className="h-10 px-5 bg-white text-emerald-700 font-semibold text-sm rounded-lg hover:bg-gray-100 transition-colors shrink-0">
              Subscribe
            </button>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Column 1: About */}
          <div>
            <button
              onClick={() => handleNav('home')}
              className="flex items-center gap-2 mb-4"
            >
              <Store className="size-7 text-emerald-400" />
              <span className="text-xl font-bold text-white">
                Market<span className="text-emerald-400">Zone</span>
              </span>
            </button>
            <p className="text-sm leading-relaxed text-gray-400 mb-5">
              Your one-stop marketplace for quality products from trusted sellers.
              Shop from thousands of brands and enjoy fast delivery, easy returns,
              and secure payments.
            </p>
            <div className="flex items-center gap-3">
              <a
                href="#"
                className="size-9 rounded-full bg-gray-800 hover:bg-emerald-600 flex items-center justify-center transition-colors"
              >
                <Facebook className="size-4" />
              </a>
              <a
                href="#"
                className="size-9 rounded-full bg-gray-800 hover:bg-emerald-600 flex items-center justify-center transition-colors"
              >
                <Twitter className="size-4" />
              </a>
              <a
                href="#"
                className="size-9 rounded-full bg-gray-800 hover:bg-emerald-600 flex items-center justify-center transition-colors"
              >
                <Instagram className="size-4" />
              </a>
              <a
                href="#"
                className="size-9 rounded-full bg-gray-800 hover:bg-emerald-600 flex items-center justify-center transition-colors"
              >
                <Youtube className="size-4" />
              </a>
            </div>
            <div className="mt-5 space-y-2">
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <MapPin className="size-4 text-emerald-400 shrink-0" />
                123 Market Street, NY 10001
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Phone className="size-4 text-emerald-400 shrink-0" />
                1-800-MARKET
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Mail className="size-4 text-emerald-400 shrink-0" />
                support@marketzone.com
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => handleNav(link.page, link.params)}
                    className="text-sm text-gray-400 hover:text-emerald-400 transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Customer Service */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Customer Service
            </h3>
            <ul className="space-y-2.5">
              {customerService.map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => handleNav(link.page, link.params)}
                    className="text-sm text-gray-400 hover:text-emerald-400 transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Sell With Us */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Sell With Us
            </h3>
            <ul className="space-y-2.5">
              {sellWithUs.map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => handleNav(link.page, link.params)}
                    className="text-sm text-gray-400 hover:text-emerald-400 transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <Separator className="bg-gray-800" />
      <div className="max-w-7xl mx-auto px-4 py-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            &copy; {new Date().getFullYear()} MarketZone. All rights reserved.
          </p>

          {/* Payment Methods */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 mr-1">We accept:</span>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 bg-gray-800 rounded text-[10px] font-bold text-blue-400 border border-gray-700">
                VISA
              </span>
              <span className="px-2 py-1 bg-gray-800 rounded text-[10px] font-bold text-red-400 border border-gray-700">
                MC
              </span>
              <span className="px-2 py-1 bg-gray-800 rounded text-[10px] font-bold text-blue-300 border border-gray-700">
                PayPal
              </span>
              <span className="px-2 py-1 bg-gray-800 rounded text-[10px] font-bold text-amber-400 border border-gray-700">
                Apple Pay
              </span>
            </div>
          </div>

          {/* Legal Links */}
          <div className="flex items-center gap-4">
            <button className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
              Privacy Policy
            </button>
            <button className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
              Terms of Service
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
