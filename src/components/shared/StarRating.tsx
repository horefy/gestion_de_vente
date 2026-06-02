'use client';

import { Star, StarHalf } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
  count?: number;
}

const sizeMap = {
  sm: { icon: 'size-3', text: 'text-xs', gap: 'gap-0.5' },
  md: { icon: 'size-4', text: 'text-sm', gap: 'gap-1' },
  lg: { icon: 'size-5', text: 'text-base', gap: 'gap-1' },
};

export default function StarRating({
  rating,
  maxRating = 5,
  size = 'md',
  showCount = false,
  count,
}: StarRatingProps) {
  const s = sizeMap[size];
  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.25 && rating - fullStars < 0.75;
  const emptyStars = maxRating - fullStars - (hasHalf ? 1 : 0);

  // If rating is >= 0.75 of the next star, round up to full
  const adjustedFull = rating - fullStars >= 0.75 ? fullStars + 1 : fullStars;
  const adjustedHasHalf =
    rating - fullStars >= 0.25 && rating - fullStars < 0.75;
  const adjustedEmpty =
    maxRating - adjustedFull - (adjustedHasHalf ? 1 : 0);

  return (
    <div className={`inline-flex items-center ${s.gap}`}>
      <div className={`inline-flex items-center ${s.gap}`}>
        {Array.from({ length: adjustedFull }).map((_, i) => (
          <Star
            key={`full-${i}`}
            className={`${s.icon} fill-emerald-500 text-emerald-500`}
          />
        ))}
        {adjustedHasHalf && (
          <div className="relative inline-flex">
            <Star className={`${s.icon} text-muted-foreground/30`} />
            <div className="absolute inset-0 overflow-hidden w-1/2">
              <Star
                className={`${s.icon} fill-emerald-500 text-emerald-500`}
              />
            </div>
          </div>
        )}
        {Array.from({ length: adjustedEmpty }).map((_, i) => (
          <Star
            key={`empty-${i}`}
            className={`${s.icon} text-muted-foreground/30`}
          />
        ))}
      </div>
      {showCount && count !== undefined && (
        <span className={`${s.text} text-muted-foreground`}>
          ({count.toLocaleString()})
        </span>
      )}
    </div>
  );
}
