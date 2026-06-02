'use client';

import { useStore } from '@/store/useStore';
import { Package } from 'lucide-react';

interface CategoryCardProps {
  category: {
    id: string;
    name: string;
    slug: string;
    icon?: string;
    image?: string;
    _count?: { products: number };
  };
}

export default function CategoryCard({ category }: CategoryCardProps) {
  const { navigate } = useStore();

  const handleClick = () => {
    navigate('category', { id: category.id, slug: category.slug });
  };

  const productCount = category._count?.products ?? 0;

  return (
    <button
      onClick={handleClick}
      className="group relative flex flex-col items-center justify-center rounded-xl border bg-card p-6 transition-all duration-200 hover:scale-[1.03] hover:shadow-lg hover:shadow-emerald-100/50 hover:border-emerald-200 cursor-pointer text-center w-full aspect-square overflow-hidden"
    >
      {/* Background gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/0 to-emerald-100/0 group-hover:from-emerald-50/80 group-hover:to-emerald-100/40 transition-all duration-300" />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-3">
        {/* Icon or Image */}
        {category.image ? (
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden bg-emerald-50 flex items-center justify-center ring-2 ring-emerald-100 group-hover:ring-emerald-200 transition-all duration-200">
            <img
              src={category.image}
              alt={category.name}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-emerald-50 flex items-center justify-center ring-2 ring-emerald-100 group-hover:ring-emerald-200 group-hover:bg-emerald-100 transition-all duration-200">
            {category.icon ? (
              <span className="text-2xl md:text-3xl">{category.icon}</span>
            ) : (
              <Package className="size-7 text-emerald-600 group-hover:text-emerald-700 transition-colors duration-200" />
            )}
          </div>
        )}

        {/* Category Name */}
        <h3 className="font-semibold text-foreground text-sm md:text-base line-clamp-1 group-hover:text-emerald-700 transition-colors duration-200">
          {category.name}
        </h3>

        {/* Product Count */}
        <span className="text-xs text-muted-foreground">
          {productCount} {productCount === 1 ? 'product' : 'products'}
        </span>
      </div>
    </button>
  );
}
