'use client';
import { getAuthToken, setAuthToken } from '@/lib/auth-storage';

import { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { toast } from 'sonner';
import {
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  Tag,
  Truck,
  CreditCard,
  ShieldCheck,
  ArrowRight,
  Loader2,
  X,
  MapPin,
  Info,
} from 'lucide-react';

function parseImages(imagesJson: string): string[] {
  try {
    const parsed = JSON.parse(imagesJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function CartPage() {
  const { cartItems, cartTotal, updateCartItem, removeCartItem, navigate, user, language } = useStore();
  const lang = language;
  const formatPrice = (price: number) => {
    const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
    return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
  };

  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    type: string;
    value: number;
    discountAmount: number;
    freeShipping: boolean;
  } | null>(null);
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());
  const [removeConfirm, setRemoveConfirm] = useState<{ open: boolean; itemId: string; itemName: string }>({ open: false, itemId: '', itemName: '' });

  // Dynamic shipping
  const [shippingCost, setShippingCost] = useState(0);
  const [deliveryMode, setDeliveryMode] = useState<string>('');
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(250000);
  const [shippingLoading, setShippingLoading] = useState(false);

  // Calculate shipping cost dynamically from API
  useEffect(() => {
    const calculateShipping = async () => {
      if (cartItems.length === 0) {
        setShippingCost(0);
        setDeliveryMode('');
        return;
      }

      if (appliedCoupon?.freeShipping) {
        setShippingCost(0);
        setDeliveryMode('FREE');
        return;
      }

      setShippingLoading(true);
      try {
        // Get unique seller IDs from cart items
        const sellerIds = [...new Set(cartItems.map(item => item.product.seller?.shopName).filter(Boolean))];
        
        // For simplicity with multi-seller carts, we calculate based on the first seller's rates
        // In a more advanced implementation, we would calculate per seller
        const firstItem = cartItems[0];
        
        // We need to get seller ID - it's not in the CartItemType directly
        // Let's fetch from the cart API to get seller details
        const token = getAuthToken();
        const headers: Record<string, string> = {};
        if (token) headers['x-auth-token'] = token;

        const cartRes = await fetch('/api/cart', { credentials: 'include', headers });
        const cartData = await cartRes.json();
        
        if (cartData.success && cartData.data?.items?.length > 0) {
          // Get the seller ID from the first item
          const sellerId = cartData.data.items[0]?.product?.seller?.id;
          
          if (sellerId) {
            // Calculate shipping based on seller settings
            const res = await fetch('/api/delivery/calculate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sellerId, cartTotal }),
            });
            const data = await res.json();
            if (data.success && data.data) {
              setShippingCost(data.data.shippingCost);
              setDeliveryMode(data.data.deliveryMode);
              setFreeDeliveryThreshold(data.data.freeDeliveryThreshold || 250000);
            } else {
              // Fallback: use default calculation
              setShippingCost(cartTotal >= 250000 ? 0 : 25000);
              setDeliveryMode(cartTotal >= 250000 ? 'FREE' : 'PROVINCE');
              setFreeDeliveryThreshold(250000);
            }
          } else {
            // No seller ID available, use default
            setShippingCost(cartTotal >= 250000 ? 0 : 25000);
            setDeliveryMode(cartTotal >= 250000 ? 'FREE' : 'PROVINCE');
            setFreeDeliveryThreshold(250000);
          }
        } else {
          setShippingCost(cartTotal >= 250000 ? 0 : 25000);
          setDeliveryMode(cartTotal >= 250000 ? 'FREE' : 'PROVINCE');
          setFreeDeliveryThreshold(250000);
        }
      } catch {
        setShippingCost(cartTotal >= 250000 ? 0 : 25000);
        setDeliveryMode(cartTotal >= 250000 ? 'FREE' : 'PROVINCE');
        setFreeDeliveryThreshold(250000);
      } finally {
        setShippingLoading(false);
      }
    };

    calculateShipping();
  }, [cartItems, cartTotal, appliedCoupon?.freeShipping]);

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const totalAmount = cartTotal - discountAmount + shippingCost;

  const handleQuantityChange = async (cartItemId: string, newQty: number) => {
    if (newQty < 1) return;
    setUpdatingItems((prev) => new Set(prev).add(cartItemId));
    await updateCartItem(cartItemId, newQty);
    setUpdatingItems((prev) => {
      const next = new Set(prev);
      next.delete(cartItemId);
      return next;
    });
  };

  const handleRemoveItem = async (cartItemId: string) => {
    await removeCartItem(cartItemId);
    toast.success(t('toast.removedFromCart', lang));
    setRemoveConfirm({ open: false, itemId: '', itemName: '' });
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ code: couponCode, cartTotal }),
      });
      const data = await res.json();
      if (data.success) {
        setAppliedCoupon(data.data);
        toast.success(t('cart.couponApplied', lang), { description: `${t('cart.youSaved', lang)} ${formatPrice(data.data.discountAmount)}` });
      } else {
        toast.error(t('cart.invalidCoupon', lang), { description: data.error });
      }
    } catch {
      toast.error(t('cart.failedValidate', lang));
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    toast.success(t('cart.couponRemoved', lang));
  };

  const handleCheckout = () => {
    if (!user) {
      toast.error(t('cart.pleaseSignIn', lang));
      navigate('auth', { mode: 'login' });
      return;
    }
    navigate('checkout');
  };

  if (cartItems.length === 0) {
    return (
      <div className="min-h-[60vh]">
        <EmptyState
          icon={<ShoppingCart className="size-16" strokeWidth={1} />}
          title={t('cart.empty', lang)}
          description={t('cart.emptyDescLong', lang)}
          actionLabel={t('cart.startShopping', lang)}
          onAction={() => navigate('home')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">{t('cart.shoppingCart', lang)}</h1>
          <p className="text-muted-foreground mt-1">{cartItems.length} {t('cart.itemsInCart', lang)}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('home')}
          className="text-blue-600 border-blue-200 hover:bg-blue-50"
        >
          <ShoppingBag className="size-4 mr-2" />
          {t('cart.continueShopping', lang)}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item) => {
            const itemImages = parseImages(item.product.images);
            const unitPrice = item.variant?.price || item.product.price;
            const lineTotal = unitPrice * item.quantity;
            const isUpdating = updatingItems.has(item.id);

            return (
              <Card key={item.id} className="overflow-hidden">
                <CardContent className="p-4 md:p-6">
                  <div className="flex gap-4">
                    {/* Product Image */}
                    <div
                      className="size-20 md:size-24 rounded-lg overflow-hidden bg-muted flex-shrink-0 cursor-pointer"
                      onClick={() => navigate('product', { id: item.productId, slug: item.product.slug })}
                    >
                      {itemImages[0] ? (
                        <img
                          src={itemImages[0]}
                          alt={item.product.name}
                          className="size-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="size-full flex items-center justify-center">
                          <ShoppingBag className="size-8 text-muted-foreground/30" />
                        </div>
                      )}
                    </div>

                    {/* Item Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3
                            className="font-semibold text-foreground hover:text-blue-600 cursor-pointer transition-colors truncate"
                            onClick={() => navigate('product', { id: item.productId, slug: item.product.slug })}
                          >
                            {item.product.name}
                          </h3>
                          {item.variant && (
                            <Badge variant="secondary" className="mt-1 text-xs">
                              {item.variant.name}
                            </Badge>
                          )}
                          <p className="text-sm text-muted-foreground mt-1">
                            {t('product.soldBy', lang)} <span className="text-foreground">{item.product.seller.shopName}</span>
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-red-500 flex-shrink-0 min-h-[44px] min-w-[44px]"
                          onClick={() => setRemoveConfirm({ open: true, itemId: item.id, itemName: item.product.name })}
                          aria-label={`${t('cart.removeItem', lang)} - ${item.product.name}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>

                      <div className="flex items-end justify-between mt-3">
                        {/* Quantity Controls */}
                        <div className="flex items-center border rounded-lg">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-none min-h-[44px] min-w-[44px]"
                            onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1 || isUpdating}
                            aria-label={t('cart.updateQuantity', lang)}
                          >
                            <Minus className="size-3" />
                          </Button>
                          <span className="w-10 text-center text-sm font-medium">
                            {isUpdating ? <Loader2 className="size-3 animate-spin mx-auto" /> : item.quantity}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-none min-h-[44px] min-w-[44px]"
                            onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                            disabled={isUpdating}
                            aria-label={t('cart.updateQuantity', lang)}
                          >
                            <Plus className="size-3" />
                          </Button>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">{formatPrice(unitPrice)} / {t('product.each', lang)}</p>
                          <p className="font-bold text-foreground">{formatPrice(lineTotal)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Right Column - Order Summary */}
        <div className="lg:col-span-1">
          <Card className="sticky top-4">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">{t('cart.orderSummary', lang)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('cart.subtotal', lang)}</span>
                  <span className="font-medium">{formatPrice(cartTotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Truck className="size-3.5" />
                    {t('cart.shipping', lang)}
                  </span>
                  <span className="font-medium">
                    {shippingLoading ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : shippingCost === 0 ? (
                      <span className="text-blue-600">{t('cart.free', lang)}</span>
                    ) : (
                      formatPrice(shippingCost)
                    )}
                  </span>
                </div>
                {shippingCost > 0 && deliveryMode && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3" />
                    {deliveryMode === 'VILLE'
                      ? (lang === 'fr' ? 'Livraison en ville' : 'City delivery')
                      : (lang === 'fr' ? 'Livraison en province' : 'Province delivery')}
                  </div>
                )}
                {(shippingCost > 0 || (cartTotal < freeDeliveryThreshold && cartTotal > 0)) && (
                  <p className="text-xs text-blue-600">
                    <Truck className="size-3 inline mr-1" />
                    {t('product.freeShippingOver', lang).replace('{amount}', formatPrice(freeDeliveryThreshold))}
                  </p>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-600">{t('cart.discount', lang)}</span>
                    <span className="font-medium text-blue-600">-{formatPrice(discountAmount)}</span>
                  </div>
                )}
              </div>

              <Separator />

              {/* Coupon Code */}
              <div className="space-y-2">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Tag className="size-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-700">{appliedCoupon.code}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-blue-600 hover:text-red-500"
                      onClick={handleRemoveCoupon}
                    >
                      <X className="size-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      placeholder={t('cart.couponCode', lang)}
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="text-sm"
                      onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleApplyCoupon}
                      disabled={couponLoading || !couponCode.trim()}
                      className="border-blue-200 text-blue-600 hover:bg-blue-50"
                    >
                      {couponLoading ? <Loader2 className="size-3 animate-spin" /> : t('cart.applyCoupon', lang)}
                    </Button>
                  </div>
                )}
              </div>

              <Separator />

              <div className="flex justify-between items-center">
                <span className="font-semibold text-lg">{t('cart.total', lang)}</span>
                <span className="font-bold text-xl text-foreground">{formatPrice(totalAmount)}</span>
              </div>

              <Button
                onClick={handleCheckout}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 text-base"
              >
                {t('cart.proceedCheckout', lang)}
                <ArrowRight className="size-4 ml-2" />
              </Button>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate('home')}
              >
                {t('cart.continueShopping', lang)}
              </Button>

              {/* Payment methods */}
              <div className="pt-4 border-t">
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck className="size-4 text-blue-600" />
                  <span className="text-xs font-medium text-muted-foreground">{t('cart.secureCheckoutLabel', lang)}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <CreditCard className="size-4" />
                  <span>VISA</span>
                  <span>MC</span>
                  <span>PayPal</span>
                  <span>Apple Pay</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Remove Item Confirmation Dialog */}
      <ConfirmDialog
        open={removeConfirm.open}
        onOpenChange={(open) => setRemoveConfirm((prev) => ({ ...prev, open }))}
        title={t('confirm.removeCartItem', lang)}
        message={t('confirm.removeCartItemMsg', lang)}
        confirmLabel={t('cart.removeItem', lang)}
        cancelLabel={t('common.cancel', lang)}
        onConfirm={() => handleRemoveItem(removeConfirm.itemId)}
        variant="danger"
      />
    </div>
  );
}
