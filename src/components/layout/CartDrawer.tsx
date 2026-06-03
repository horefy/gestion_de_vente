'use client';

import React from 'react';
import { useStore, CartItemType } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { formatPrice } from '@/components/shared/PriceDisplay';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetDescription,
} from '@/components/ui/sheet';
import {
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';

function CartItemRow({ item }: { item: CartItemType }) {
  const { updateCartItem, removeCartItem, navigate, setCartDrawerOpen, language } = useStore();
  const lang = language;

  const productImage = (() => {
    try {
      const imgs = JSON.parse(item.product.images);
      return Array.isArray(imgs) && imgs.length > 0 ? imgs[0] : '/placeholder.png';
    } catch {
      return '/placeholder.png';
    }
  })();

  const price = item.variant?.price || item.product.price;
  const lineTotal = price * item.quantity;

  return (
    <div className="flex gap-3 py-3">
      {/* Product Image */}
      <button
        onClick={() => {
          setCartDrawerOpen(false);
          navigate('product', { slug: item.product.slug });
        }}
        className="size-20 rounded-lg overflow-hidden bg-gray-100 shrink-0 border border-gray-200"
      >
        <img
          src={productImage}
          alt={item.product.name}
          className="size-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjZjNmNGY2Ii8+PHRleHQgeD0iNDAiIHk9IjQwIiBmb250LXNpemU9IjEyIiBmaWxsPSIjOWNhM2FmIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1nPC90ZXh0Pjwvc3ZnPg==';
          }}
        />
      </button>

      {/* Product Info */}
      <div className="flex-1 min-w-0">
        <button
          onClick={() => {
            setCartDrawerOpen(false);
            navigate('product', { slug: item.product.slug });
          }}
          className="text-sm font-medium text-gray-900 hover:text-emerald-600 line-clamp-2 text-left transition-colors"
        >
          {item.product.name}
        </button>

        {item.variant && (
          <p className="text-xs text-gray-500 mt-0.5">
            {item.variant.name}
          </p>
        )}

        <p className="text-xs text-gray-400 mt-0.5">
          {item.product.seller?.shopName}
        </p>

        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center border border-gray-200 rounded-lg">
            <button
              onClick={() => updateCartItem(item.id, Math.max(1, item.quantity - 1))}
              className="size-7 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-l-lg transition-colors"
              disabled={item.quantity <= 1}
            >
              <Minus className="size-3" />
            </button>
            <span className="size-7 flex items-center justify-center text-xs font-medium text-gray-900">
              {item.quantity}
            </span>
            <button
              onClick={() => updateCartItem(item.id, item.quantity + 1)}
              className="size-7 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-r-lg transition-colors"
            >
              <Plus className="size-3" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-900">
              {formatPrice(lineTotal, lang)}
            </span>
            <button
              onClick={() => removeCartItem(item.id)}
              className="size-7 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const {
    cartItems,
    cartTotal,
    cartCount,
    isCartDrawerOpen,
    setCartDrawerOpen,
    navigate,
    language,
  } = useStore();
  const lang = language;

  return (
    <Sheet open={isCartDrawerOpen} onOpenChange={setCartDrawerOpen}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0">
        <SheetHeader className="px-4 pt-4 pb-2 border-b">
          <div className="flex items-center gap-2">
            <ShoppingCart className="size-5 text-emerald-600" />
            <SheetTitle className="text-lg">
              {t('cart.title', lang)}
              {cartCount > 0 && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({cartCount} {cartCount === 1 ? t('home.product', lang) : t('home.products', lang)})
                </span>
              )}
            </SheetTitle>
          </div>
          <SheetDescription className="sr-only">
            {t('cart.title', lang)}
          </SheetDescription>
        </SheetHeader>

        {cartItems.length === 0 ? (
          /* Empty Cart State */
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
            <div className="size-20 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <ShoppingBag className="size-10 text-gray-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {t('cart.empty', lang)}
            </h3>
            <p className="text-sm text-gray-500 mb-6 text-center">
              {t('cart.emptyDesc', lang)}
            </p>
            <Button
              onClick={() => {
                setCartDrawerOpen(false);
                navigate('home');
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {t('cart.continueShopping', lang)}
              <ArrowRight className="size-4 ml-1" />
            </Button>
          </div>
        ) : (
          <>
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-4 py-2">
              {cartItems.map((item) => (
                <React.Fragment key={item.id}>
                  <CartItemRow item={item} />
                  <Separator className="last:hidden" />
                </React.Fragment>
              ))}
            </div>

            {/* Cart Footer */}
            <SheetFooter className="border-t bg-gray-50 p-4 gap-3">
              <div className="w-full space-y-3">
                {/* Subtotal */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{t('cart.subtotal', lang)}</span>
                  <span className="text-lg font-bold text-gray-900">
                    {formatPrice(cartTotal, lang)}
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {t('cart.shipping', lang)} & {t('cart.tax', lang)} — {t('checkout.review', lang)}
                </p>

                {/* Action Buttons */}
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-11"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate('checkout');
                  }}
                >
                  {t('cart.checkout', lang)}
                  <ArrowRight className="size-4 ml-1" />
                </Button>
                <Button
                  variant="outline"
                  className="w-full h-10 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate('cart');
                  }}
                >
                  {t('cart.title', lang)}
                </Button>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
