'use client';

import { Badge } from '@/components/ui/badge';

interface PriceDisplayProps {
  price: number;
  comparePrice?: number;
  size?: 'sm' | 'md' | 'lg';
  currency?: string;
}

const sizeMap = {
  sm: { price: 'text-sm', compare: 'text-xs', badge: 'text-[10px] px-1.5 py-0' },
  md: { price: 'text-lg', compare: 'text-sm', badge: 'text-xs px-2 py-0.5' },
  lg: { price: 'text-2xl', compare: 'text-base', badge: 'text-xs px-2 py-0.5' },
};

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export default function PriceDisplay({
  price,
  comparePrice,
  size = 'md',
  currency = 'USD',
}: PriceDisplayProps) {
  const s = sizeMap[size];
  const hasDiscount = comparePrice && comparePrice > price;
  const discountPercent = hasDiscount
    ? Math.round(((comparePrice - price) / comparePrice) * 100)
    : 0;

  return (
    <div className="inline-flex items-center gap-2 flex-wrap">
      <span className={`${s.price} font-bold text-emerald-600`}>
        {formatPrice(price, currency)}
      </span>
      {hasDiscount && (
        <>
          <span
            className={`${s.compare} text-muted-foreground line-through`}
          >
            {formatPrice(comparePrice, currency)}
          </span>
          <Badge
            className={`${s.badge} bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 font-semibold`}
          >
            {discountPercent}% OFF
          </Badge>
        </>
      )}
    </div>
  );
}
