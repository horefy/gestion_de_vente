'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Package, MapPin, CreditCard, Truck } from 'lucide-react';
import InvoiceDownload from '@/components/shared/InvoiceDownload';

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  shippingAddress: string;
  trackingNumber?: string;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    variantName?: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    status: string;
    product?: { images: string };
  }[];
  payment?: {
    status: string;
    method: string;
    amount: number;
  };
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  PROCESSING: 'bg-purple-100 text-purple-800',
  SHIPPED: 'bg-emerald-100 text-emerald-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
  REFUNDED: 'bg-orange-100 text-orange-800',
};

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('marketzone_auth_token') : null;
  const headers: Record<string, string> = {};
  if (token) headers['x-auth-token'] = token;
  return headers;
}

export function OrderDetailPage() {
  const { pageParams, goBack, language } = useStore();
  const lang = language;
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const formatPrice = (price: number) => {
    const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
    return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  useEffect(() => {
    async function loadOrder() {
      try {
        const res = await fetch(`/api/orders/${pageParams.id}?XTransformPort=3030`, {
          credentials: 'include',
          headers: getAuthHeaders(),
        });
        const data = await res.json();
        if (data.success) {
          setOrder(data.data);
        }
      } catch (error) {
        console.error('Failed to load order:', error);
      } finally {
        setIsLoading(false);
      }
    }
    if (pageParams.id) loadOrder();
  }, [pageParams.id]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3" />
          <div className="h-40 bg-muted rounded" />
          <div className="h-40 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">{t('client.noOrders', lang)}</p>
        <Button variant="outline" className="mt-4" onClick={goBack}>
          {t('common.back', lang)}
        </Button>
      </div>
    );
  }

  let shippingAddr: Record<string, string> = {};
  try {
    shippingAddr = JSON.parse(order.shippingAddress);
  } catch {
    shippingAddr = { street: order.shippingAddress };
  }

  // Get payment method display name
  const getPaymentMethodName = (method: string) => {
    switch (method) {
      case 'mvola': return t('checkout.mvola', lang);
      case 'orange': return t('checkout.orangeMoney', lang);
      case 'card': return t('checkout.creditCard', lang);
      default: return method;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" onClick={goBack}>
          <ArrowLeft className="mr-2 h-4 w-4" /> {t('common.back', lang)}
        </Button>
        <InvoiceDownload
          order={{
            orderNumber: order.orderNumber,
            date: order.createdAt,
            customerName: typeof window !== 'undefined' ? (localStorage.getItem('marketzone_user_name') || '') : '',
            items: order.items.map(item => ({
              name: item.productName,
              variantName: item.variantName,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            })),
            subtotal: order.subtotal,
            shippingCost: order.shippingCost,
            taxAmount: order.taxAmount,
            discountAmount: order.discountAmount,
            totalAmount: order.totalAmount,
            paymentMethod: order.payment ? getPaymentMethodName(order.payment.method) : '',
            shippingAddress: order.shippingAddress,
          }}
          language={lang}
        />
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{t('client.orderNumber', lang)} #{order.orderNumber}</h1>
          <p className="text-muted-foreground">
            {formatDate(order.createdAt)}
          </p>
        </div>
        <Badge className={statusColors[order.status] || 'bg-gray-100 text-gray-800'}>
          {t(`status.${order.status}`, lang)}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" /> {t('client.orderItems', lang)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="h-16 w-16 bg-muted rounded flex items-center justify-center overflow-hidden">
                      {item.product?.images ? (
                        (() => {
                          try {
                            const imgs = JSON.parse(item.product.images);
                            return imgs[0] ? (
                              <img src={imgs[0]} alt={item.productName} className="w-full h-full object-cover" />
                            ) : (
                              <Package className="size-6 text-muted-foreground/30" />
                            );
                          } catch {
                            return <Package className="size-6 text-muted-foreground/30" />;
                          }
                        })()
                      ) : (
                        <Package className="size-6 text-muted-foreground/30" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{item.productName}</p>
                      {item.variantName && (
                        <p className="text-sm text-muted-foreground">{item.variantName}</p>
                      )}
                      <p className="text-sm text-muted-foreground">{t('invoice.quantity', lang)}: {item.quantity} × {formatPrice(item.unitPrice)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatPrice(item.totalPrice)}</p>
                      <Badge variant="outline" className={`text-xs ${statusColors[item.status]}`}>
                        {t(`status.${item.status}`, lang)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tracking */}
          {order.trackingNumber && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5" /> {t('nav.trackOrder', lang)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p>{t('nav.trackOrder', lang)}: <span className="font-mono font-medium">{order.trackingNumber}</span></p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle>{t('checkout.orderSummary', lang)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('invoice.subtotal', lang)}</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('invoice.shipping', lang)}</span>
                <span>{order.shippingCost === 0 ? <span className="text-emerald-600">{t('invoice.free', lang)}</span> : formatPrice(order.shippingCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('invoice.tax', lang)}</span>
                <span>{formatPrice(order.taxAmount)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>{t('invoice.discount', lang)}</span>
                  <span>-{formatPrice(order.discountAmount)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>{t('invoice.total', lang)}</span>
                <span>{formatPrice(order.totalAmount)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" /> {t('invoice.shippingAddress', lang)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {shippingAddr.firstName && (
                <p>{shippingAddr.firstName} {shippingAddr.lastName}</p>
              )}
              {shippingAddr.street && (
                <p className="text-sm text-muted-foreground">{shippingAddr.street}</p>
              )}
              <p className="text-sm text-muted-foreground">
                {[shippingAddr.city, shippingAddr.state, shippingAddr.zipCode].filter(Boolean).join(', ')}
              </p>
              {shippingAddr.country && (
                <p className="text-sm text-muted-foreground">{shippingAddr.country}</p>
              )}
              {shippingAddr.phone && (
                <p className="text-sm text-muted-foreground">{shippingAddr.phone}</p>
              )}
            </CardContent>
          </Card>

          {/* Payment */}
          {order.payment && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" /> {t('client.payment', lang)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{getPaymentMethodName(order.payment.method)}</p>
                <Badge className={statusColors[order.payment.status] || ''}>
                  {t(`status.${order.payment.status}`, lang)}
                </Badge>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
