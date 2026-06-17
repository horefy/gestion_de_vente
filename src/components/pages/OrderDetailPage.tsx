'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  Package,
  MapPin,
  CreditCard,
  Truck,
  Clock,
  CheckCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import InvoiceDownload from '@/components/shared/InvoiceDownload';

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  userId?: string;
  subtotal: number;
  shippingCost: number;
  taxAmount?: number;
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

interface TimelineEntry {
  id: string;
  status: string;
  note: string | null;
  actorRole: string | null;
  createdAt: string;
  synthesized?: boolean;
}

interface TimelineData {
  timeline: TimelineEntry[];
  currentStatus: string;
  trackingNumber: string | null;
  paymentStatus: string | null;
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  PROCESSING: 'bg-purple-100 text-purple-800',
  SHIPPED: 'bg-blue-100 text-blue-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
  REFUNDED: 'bg-orange-100 text-orange-800',
};

// Étapes ordonnées du suivi de commande
const TIMELINE_STEPS: {
  status: string;
  fr: string;
  en: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { status: 'PENDING', fr: 'Commande passée', en: 'Order placed', icon: Clock },
  {
    status: 'CONFIRMED',
    fr: 'Paiement vérifié',
    en: 'Payment verified',
    icon: CreditCard,
  },
  {
    status: 'PROCESSING',
    fr: 'En préparation',
    en: 'Processing',
    icon: Package,
  },
  { status: 'SHIPPED', fr: 'Expédiée', en: 'Shipped', icon: Truck },
  {
    status: 'DELIVERED',
    fr: 'Livrée',
    en: 'Delivered',
    icon: CheckCircle,
  },
];

const STATUS_LEVEL: Record<string, number> = {
  PENDING: 0,
  CONFIRMED: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  DELIVERED: 4,
};

function getAuthHeaders(): Record<string, string> {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('marketzone_auth_token')
      : null;
  const headers: Record<string, string> = {};
  if (token) headers['x-auth-token'] = token;
  return headers;
}

export function OrderDetailPage() {
  const { pageParams, goBack, language, user } = useStore();
  const lang = language;
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeline, setTimeline] = useState<TimelineData | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const formatPrice = (price: number) => {
    const formatted = new Intl.NumberFormat(
      lang === 'fr' ? 'fr-FR' : 'en-US',
      {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }
    ).format(price);
    return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  const formatDateTime = (dateStr: string) =>
    new Date(dateStr).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const loadOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${pageParams.id}`, {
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
  }, [pageParams.id]);

  const loadTimeline = useCallback(async () => {
    if (!pageParams.id) return;
    try {
      const res = await fetch(`/api/orders/${pageParams.id}/timeline`, {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setTimeline(data.data);
      }
    } catch (error) {
      console.error('Failed to load timeline:', error);
    }
  }, [pageParams.id]);

  useEffect(() => {
    if (pageParams.id) {
      loadOrder();
      loadTimeline();
    }
  }, [pageParams.id, loadOrder, loadTimeline]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          reason: cancelReason.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(
          lang === 'fr'
            ? 'Commande annulée'
            : 'Order cancelled'
        );
        setCancelDialogOpen(false);
        setCancelReason('');
        await Promise.all([loadOrder(), loadTimeline()]);
      } else {
        toast.error(
          data.error ||
            (lang === 'fr'
              ? "Échec de l'annulation"
              : 'Failed to cancel order')
        );
      }
    } catch {
      toast.error(
        lang === 'fr'
          ? 'Erreur réseau, réessayez.'
          : 'Network error, try again.'
      );
    } finally {
      setCancelling(false);
    }
  };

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
        <p className="text-muted-foreground">
          {t('client.noOrders', lang)}
        </p>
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
      case 'mvola':
        return t('checkout.mvola', lang);
      case 'orange':
        return t('checkout.orangeMoney', lang);
      case 'card':
        return t('checkout.creditCard', lang);
      default:
        return method;
    }
  };

  // Déterminer l'étape courante dans la timeline (hors annulation)
  const currentLevel = STATUS_LEVEL[order.status] ?? 0;
  const isCancelled = order.status === 'CANCELLED';

  // L'utilisateur peut-il annuler cette commande ?
  const canCancel =
    !isCancelled &&
    ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status) &&
    !!user &&
    order.userId === user.id;

  // Trouver la date d'une étape donnée dans la timeline
  const findTimelineEntry = (status: string) =>
    timeline?.timeline.find((tE) => tE.status === status);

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
            customerName:
              typeof window !== 'undefined'
                ? localStorage.getItem('marketzone_user_name') || ''
                : '',
            items: order.items.map((item) => ({
              name: item.productName,
              variantName: item.variantName,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            })),
            subtotal: order.subtotal,
            shippingCost: order.shippingCost,
            taxAmount: 0,
            discountAmount: order.discountAmount,
            totalAmount: order.totalAmount,
            paymentMethod: order.payment
              ? getPaymentMethodName(order.payment.method)
              : '',
            shippingAddress: order.shippingAddress,
          }}
          language={lang}
        />
      </div>

      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">
            {t('client.orderNumber', lang)} #{order.orderNumber}
          </h1>
          <p className="text-muted-foreground">{formatDate(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={statusColors[order.status] || 'bg-gray-100 text-slate-800'}>
            {t(`status.${order.status}`, lang)}
          </Badge>
          {canCancel && (
            <Button
              variant="outline"
              className="border-red-300 text-red-700 hover:bg-red-50 hover:text-red-800"
              onClick={() => setCancelDialogOpen(true)}
            >
              <XCircle className="mr-2 h-4 w-4" />
              {lang === 'fr' ? 'Annuler la commande' : 'Cancel order'}
            </Button>
          )}
        </div>
      </div>

      {/* Bannière d'annulation */}
      {isCancelled && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-red-800">
              {lang === 'fr' ? 'Commande annulée' : 'Order cancelled'}
            </p>
            {timeline?.timeline.find((e) => e.status === 'CANCELLED')?.note && (
              <p className="text-sm text-red-700 mt-0.5">
                {lang === 'fr' ? 'Raison : ' : 'Reason: '}
                {
                  timeline.timeline.find((e) => e.status === 'CANCELLED')
                    ?.note
                }
              </p>
            )}
          </div>
        </div>
      )}

      {/* Numéro de suivi mis en avant */}
      {order.trackingNumber && (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 flex items-start gap-3">
          <Truck className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-blue-700 font-medium">
              {lang === 'fr' ? 'Numéro de suivi' : 'Tracking number'}
            </p>
            <p className="text-lg font-mono font-bold text-blue-900 mt-0.5 break-all">
              {order.trackingNumber}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Suivi de commande (Timeline) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5" />
                {lang === 'fr' ? 'Suivi de commande' : 'Order tracking'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isCancelled ? (
                <div className="flex items-center gap-3 py-2">
                  <div className="flex items-center justify-center h-10 w-10 rounded-full bg-red-100 text-red-600">
                    <XCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-red-800">
                      {lang === 'fr'
                        ? 'Commande annulée'
                        : 'Order cancelled'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {(() => {
                        const c = findTimelineEntry('CANCELLED');
                        return c ? formatDateTime(c.createdAt) : '';
                      })()}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="relative pl-2">
                  {/* Ligne verticale de fond */}
                  <div className="absolute left-[26px] top-3 bottom-3 w-0.5 bg-slate-200" />
                  <div className="space-y-5">
                    {TIMELINE_STEPS.map((step, idx) => {
                      const stepLevel = STATUS_LEVEL[step.status] ?? idx;
                      const isCompleted = stepLevel < currentLevel;
                      const isCurrent = stepLevel === currentLevel;
                      const isFuture = stepLevel > currentLevel;
                      const entry = findTimelineEntry(step.status);
                      const Icon = step.icon;

                      // Couleurs
                      const iconBg = isCompleted
                        ? 'bg-blue-600 text-white'
                        : isCurrent
                          ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                          : 'bg-slate-100 text-slate-400';
                      const titleColor = isFuture
                        ? 'text-slate-400'
                        : isCurrent
                          ? 'text-blue-700 font-semibold'
                          : 'text-foreground font-medium';
                      const dateColor = isFuture
                        ? 'text-slate-300'
                        : 'text-muted-foreground';

                      return (
                        <div
                          key={step.status}
                          className="relative flex items-start gap-4"
                        >
                          <div
                            className={`relative z-10 flex items-center justify-center h-10 w-10 rounded-full transition-all ${iconBg}`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : (
                              <Icon className="h-5 w-5" />
                            )}
                          </div>
                          <div className="flex-1 pt-1.5">
                            <p className={titleColor}>
                              {lang === 'fr' ? step.fr : step.en}
                            </p>
                            {entry ? (
                              <p className={`text-xs ${dateColor}`}>
                                {formatDateTime(entry.createdAt)}
                                {entry.note && entry.synthesized
                                  ? ''
                                  : entry.note
                                    ? ` · ${entry.note}`
                                    : ''}
                              </p>
                            ) : isFuture ? (
                              <p className="text-xs text-slate-300">
                                {lang === 'fr'
                                  ? 'En attente'
                                  : 'Pending'}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />{' '}
                {t('client.orderItems', lang)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-4"
                  >
                    <div className="h-16 w-16 bg-muted rounded flex items-center justify-center overflow-hidden">
                      {item.product?.images ? (
                        (() => {
                          try {
                            const imgs = JSON.parse(item.product.images);
                            return imgs[0] ? (
                              <img
                                src={imgs[0]}
                                alt={item.productName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="size-6 text-muted-foreground/30" />
                            );
                          } catch {
                            return (
                              <Package className="size-6 text-muted-foreground/30" />
                            );
                          }
                        })()
                      ) : (
                        <Package className="size-6 text-muted-foreground/30" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{item.productName}</p>
                      {item.variantName && (
                        <p className="text-sm text-muted-foreground">
                          {item.variantName}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        {t('invoice.quantity', lang)}: {item.quantity} ×{' '}
                        {formatPrice(item.unitPrice)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">
                        {formatPrice(item.totalPrice)}
                      </p>
                      <Badge
                        variant="outline"
                        className={`text-xs ${statusColors[item.status]}`}
                      >
                        {t(`status.${item.status}`, lang)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle>{t('checkout.orderSummary', lang)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t('invoice.subtotal', lang)}
                </span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t('invoice.shipping', lang)}
                </span>
                <span>
                  {order.shippingCost === 0 ? (
                    <span className="text-blue-600">
                      {t('invoice.free', lang)}
                    </span>
                  ) : (
                    formatPrice(order.shippingCost)
                  )}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-blue-600">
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
                <MapPin className="h-5 w-5" />{' '}
                {t('invoice.shippingAddress', lang)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {shippingAddr.firstName && (
                <p>
                  {shippingAddr.firstName} {shippingAddr.lastName}
                </p>
              )}
              {shippingAddr.street && (
                <p className="text-sm text-muted-foreground">
                  {shippingAddr.street}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                {[shippingAddr.city, shippingAddr.state, shippingAddr.zipCode]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              {shippingAddr.country && (
                <p className="text-sm text-muted-foreground">
                  {shippingAddr.country}
                </p>
              )}
              {shippingAddr.phone && (
                <p className="text-sm text-muted-foreground">
                  {shippingAddr.phone}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Payment */}
          {order.payment && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />{' '}
                  {t('client.payment', lang)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">
                  {getPaymentMethodName(order.payment.method)}
                </p>
                <Badge
                  className={statusColors[order.payment.status] || ''}
                >
                  {t(`status.${order.payment.status}`, lang)}
                </Badge>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Dialogue d'annulation */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              {lang === 'fr'
                ? 'Annuler cette commande'
                : 'Cancel this order'}
            </DialogTitle>
            <DialogDescription>
              {lang === 'fr'
                ? "Cette action est irréversible. Indiquez une raison (optionnel) pour informer le vendeur."
                : 'This action is irreversible. Provide a reason (optional) to inform the seller.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label htmlFor="cancel-reason">
              {lang === 'fr'
                ? 'Raison (optionnel)'
                : 'Reason (optional)'}
            </Label>
            <Textarea
              id="cancel-reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'Ex: Plus intéressé, erreur de commande...'
                  : 'E.g.: Not interested anymore, order mistake...'
              }
              rows={3}
              maxLength={500}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelDialogOpen(false)}
              disabled={cancelling}
            >
              {t('common.cancel', lang)}
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleCancel}
              disabled={cancelling}
            >
              {cancelling && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {lang === 'fr' ? 'Confirmer l\'annulation' : 'Confirm cancellation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
