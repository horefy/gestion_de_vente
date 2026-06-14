'use client';

import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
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
  Globe,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';

export default function Footer() {
  const { navigate, language, setLanguage } = useStore();
  const lang = language;
  const [footerEmail, setFooterEmail] = useState('');
  const [footerNewsletterLoading, setFooterNewsletterLoading] = useState(false);
  const [footerNewsletterSuccess, setFooterNewsletterSuccess] = useState(false);

  const handleFooterNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!footerEmail.trim()) return;
    setFooterNewsletterLoading(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: footerEmail, source: 'WEBSITE' }),
      });
      const data = await res.json();
      if (data.success) {
        setFooterEmail('');
        setFooterNewsletterSuccess(true);
        toast.success(data.message || t('home.newsletterSubscribed', lang));
        setTimeout(() => setFooterNewsletterSuccess(false), 5000);
      } else {
        toast.error(data.error || 'Subscription failed');
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setFooterNewsletterLoading(false);
    }
  };

  const handleNav = (page: string, params?: Record<string, string>) => {
    navigate(page as any, params);
    window.scrollTo(0, 0);
  };

  const quickLinks = [
    { labelKey: 'nav.home', page: 'home' as const },
    { labelKey: 'footer.allProducts', page: 'search' as const, params: { q: '' } },
    { labelKey: 'footer.newArrivals', page: 'search' as const, params: { q: '', sort: 'newest' } },
    { labelKey: 'footer.bestSellers', page: 'search' as const, params: { q: '', sort: 'popular' } },
    { labelKey: 'footer.dealsLink', page: 'search' as const, params: { q: '', deals: 'true' } },
  ];

  const customerServiceLinks = [
    { labelKey: 'footer.contactUsLink', page: 'home' as const, params: { section: 'contact' } },
    { labelKey: 'footer.faqsLink', page: 'home' as const, params: { section: 'faq' } },
    { labelKey: 'footer.shippingInfoLink', page: 'home' as const, params: { section: 'shipping' } },
    { labelKey: 'footer.returnsRefunds', page: 'home' as const, params: { section: 'returns' } },
    { labelKey: 'footer.trackOrderLink', page: 'orders' as const },
  ];

  const sellWithUsLinks = [
    { labelKey: 'footer.startSelling', page: 'seller-register' as const },
    { labelKey: 'footer.sellerDashboard', page: 'seller-dashboard' as const },
    { labelKey: 'footer.sellerGuide', page: 'home' as const, params: { section: 'seller-guide' } },
    { labelKey: 'footer.commissionRates', page: 'home' as const, params: { section: 'commission' } },
  ];

  return (
    <footer className="bg-gray-900 text-gray-300 mt-auto">
      {/* Newsletter / Promo Bar */}
      <div className="bg-emerald-600">
        <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-white">
            <Mail className="size-6 shrink-0" />
            <div>
              <p className="font-semibold text-sm">{t('footer.newsletterTitle', lang)}</p>
              <p className="text-emerald-100 text-xs">{t('footer.newsletterDesc', lang)}</p>
            </div>
          </div>
          <form onSubmit={handleFooterNewsletter} className="flex w-full sm:w-auto gap-2">
            {footerNewsletterSuccess ? (
              <div className="flex items-center gap-2 text-white bg-white/10 rounded-lg px-4 py-2 text-sm">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{t('home.newsletterSubscribed', lang)}</span>
              </div>
            ) : (
              <>
                <input
                  type="email"
                  placeholder={t('footer.emailPlaceholder', lang)}
                  value={footerEmail}
                  onChange={(e) => setFooterEmail(e.target.value)}
                  required
                  className="h-10 px-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder:text-emerald-200 text-sm focus:outline-none focus:ring-2 focus:ring-white/30 flex-1 sm:w-64"
                />
                <button
                  type="submit"
                  disabled={footerNewsletterLoading}
                  className="h-10 px-5 bg-white text-emerald-700 font-semibold text-sm rounded-lg hover:bg-gray-100 transition-colors shrink-0 disabled:opacity-60"
                >
                  {footerNewsletterLoading ? <Loader2 className="size-4 animate-spin" /> : t('footer.subscribe', lang)}
                </button>
              </>
            )}
          </form>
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
              {t('footer.aboutText', lang)}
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
                {t('topbar.phone', lang)}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Mail className="size-4 text-emerald-400 shrink-0" />
                support@marketzone.com
              </div>
            </div>
            {/* Language toggle in footer */}
            <button
              onClick={() => setLanguage(lang === 'fr' ? 'en' : 'fr')}
              className="mt-4 flex items-center gap-2 text-sm text-gray-400 hover:text-emerald-400 transition-colors"
            >
              <Globe className="size-4" />
              {lang === 'fr' ? 'Français' : 'English'}
              <span className="text-emerald-400">/</span>
              {lang === 'fr' ? 'English' : 'Français'}
            </button>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              {t('footer.quickLinks', lang)}
            </h3>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.labelKey}>
                  <button
                    onClick={() => handleNav(link.page, link.params)}
                    className="text-sm text-gray-400 hover:text-emerald-400 transition-colors"
                  >
                    {t(link.labelKey, lang)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Customer Service */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              {t('footer.customerService', lang)}
            </h3>
            <ul className="space-y-2.5">
              {customerServiceLinks.map((link) => (
                <li key={link.labelKey}>
                  <button
                    onClick={() => handleNav(link.page, link.params)}
                    className="text-sm text-gray-400 hover:text-emerald-400 transition-colors"
                  >
                    {t(link.labelKey, lang)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Sell With Us */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              {t('footer.sellWithUs', lang)}
            </h3>
            <ul className="space-y-2.5">
              {sellWithUsLinks.map((link) => (
                <li key={link.labelKey}>
                  <button
                    onClick={() => handleNav(link.page, link.params)}
                    className="text-sm text-gray-400 hover:text-emerald-400 transition-colors"
                  >
                    {t(link.labelKey, lang)}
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
            &copy; {new Date().getFullYear()} MarketZone. {t('footer.rights', lang)}
          </p>

          {/* Payment Methods */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 mr-1">{t('footer.weAccept', lang)}</span>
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
            <button
              onClick={() => handleNav('home', { section: 'privacy' })}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              {t('footer.privacy', lang)}
            </button>
            <button
              onClick={() => handleNav('home', { section: 'terms' })}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              {t('footer.terms', lang)}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
