'use client';

import { useStore } from '@/store/useStore';
import { Badge } from '@/components/ui/badge';

interface PriceDisplayProps {
  price: number;
  comparePrice?: number;
  size?: 'sm' | 'md' | 'lg';
  currency?: string; // kept for compatibility but ignored
}

const sizeMap = {
  sm: { price: 'text-sm', compare: 'text-xs', badge: 'text-[10px] px-1.5 py-0' },
  md: { price: 'text-lg', compare: 'text-sm', badge: 'text-xs px-2 py-0.5' },
  lg: { price: 'text-2xl', compare: 'text-base', badge: 'text-xs px-2 py-0.5' },
};

export function formatPrice(amount: number, lang: 'fr' | 'en'): string {
  // MGA (Malagasy Ariary) - no decimal places
  const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
}

export default function PriceDisplay({
  price,
  comparePrice,
  size = 'md',
}: PriceDisplayProps) {
  const { language } = useStore();
  const s = sizeMap[size];
  const hasDiscount = comparePrice && comparePrice > price;
  const discountPercent = hasDiscount
    ? Math.round(((comparePrice - price) / comparePrice) * 100)
    : 0;

  return (
    <div className="inline-flex items-center gap-2 flex-wrap">
      <span className={`${s.price} font-bold text-emerald-600`}>
        {formatPrice(price, language)}
      </span>
      {hasDiscount && (
        <>
          <span
            className={`${s.compare} text-muted-foreground line-through`}
          >
            {formatPrice(comparePrice, language)}
          </span>
          <Badge
            className={`${s.badge} bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 font-semibold`}
          >
            -{discountPercent}%
          </Badge>
        </>
      )}
    </div>
  );
}
