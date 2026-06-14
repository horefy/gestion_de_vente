'use client';

import { useStore, type PageName } from '@/store/useStore';
import { t } from '@/lib/i18n';
import {
  Breadcrumb as BreadcrumbNav,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { Home } from 'lucide-react';

interface BreadcrumbEntry {
  label: string;
  page?: PageName;
  params?: Record<string, string>;
}

/**
 * SiteBreadcrumb - Uses the store's navigation state to display
 * the user's current position in the site hierarchy.
 * Format: Accueil > Catégorie > Électronique > Produit
 */
export default function SiteBreadcrumb() {
  const { currentPage, pageParams, navigate, language } = useStore();
  const lang = language;

  const crumbs = buildBreadcrumbs(currentPage, pageParams, lang);

  if (crumbs.length <= 1) return null;

  return (
    <BreadcrumbNav aria-label={t('breadcrumb.navigation', lang)}>
      <BreadcrumbList>
        {crumbs.map((crumb, idx) => {
          const isLast = idx === crumbs.length - 1;
          return (
            <span key={idx} className="contents">
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (crumb.page) navigate(crumb.page, crumb.params || {});
                    }}
                    className="hover:text-emerald-600 transition-colors cursor-pointer"
                    aria-label={t('breadcrumb.navigateTo', lang) + ' ' + crumb.label}
                  >
                    {idx === 0 ? (
                      <span className="inline-flex items-center gap-1">
                        <Home className="size-3.5" />
                        {crumb.label}
                      </span>
                    ) : (
                      crumb.label
                    )}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </span>
          );
        })}
      </BreadcrumbList>
    </BreadcrumbNav>
  );
}

function buildBreadcrumbs(
  page: PageName,
  params: Record<string, any>,
  lang: 'fr' | 'en'
): BreadcrumbEntry[] {
  const crumbs: BreadcrumbEntry[] = [
    { label: t('nav.home', lang), page: 'home' },
  ];

  switch (page) {
    case 'category': {
      crumbs.push({ label: t('nav.categories', lang), page: 'home' });
      if (params.categoryName) {
        crumbs.push({
          label: params.categoryName as string,
          page: 'category',
          params: { id: params.id, slug: params.slug },
        });
      }
      break;
    }
    case 'product': {
      if (params.categoryName) {
        crumbs.push({ label: t('nav.categories', lang), page: 'home' });
        crumbs.push({
          label: params.categoryName as string,
          page: 'category',
          params: { id: params.categoryId, slug: params.categorySlug },
        });
      }
      crumbs.push({
        label: (params.productName as string) || t('product.boutique', lang),
      });
      break;
    }
    case 'search': {
      crumbs.push({ label: t('search.title', lang) });
      break;
    }
    case 'cart': {
      crumbs.push({ label: t('cart.shoppingCart', lang) });
      break;
    }
    case 'checkout': {
      crumbs.push({ label: t('cart.shoppingCart', lang), page: 'cart' });
      crumbs.push({ label: t('checkout.title', lang) });
      break;
    }
    case 'auth': {
      const mode = params.mode as string;
      crumbs.push({
        label: mode === 'register'
          ? t('auth.register', lang)
          : t('auth.login', lang),
      });
      break;
    }
    case 'wishlist': {
      crumbs.push({ label: t('wishlist.title', lang) });
      break;
    }
    case 'client-dashboard': {
      crumbs.push({ label: t('client.dashboard', lang) });
      break;
    }
    case 'seller-dashboard': {
      crumbs.push({ label: t('seller.dashboard', lang) });
      break;
    }
    case 'admin-dashboard': {
      crumbs.push({ label: t('admin.dashboard', lang) });
      break;
    }
    case 'order-detail': {
      crumbs.push({ label: t('client.dashboard', lang), page: 'client-dashboard' });
      crumbs.push({ label: t('client.myOrders', lang), page: 'client-dashboard' });
      crumbs.push({ label: `${t('client.orderNumber', lang)} #${params.orderNumber || ''}` });
      break;
    }
    default:
      break;
  }

  return crumbs;
}
