'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { toast } from 'sonner';
import {
  MapPin,
  Truck,
  CreditCard,
  ClipboardCheck,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  Plus,
  Loader2,
  ShoppingBag,
  Package,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Lock,
  Phone,
  MessageCircle,
  FileText,
  Copy,
  Check,
  Clock,
  AlertCircle,
  Tag,
  X,
} from 'lucide-react';
import InvoiceDownload from '@/components/shared/InvoiceDownload';
import { CartItemType } from '@/store/useStore';

// Types
interface Address {
  id: string;
  label: string | null;
  firstName: string;
  lastName: string;
  phone: string | null;
  street: string;
  city: string;
  state: string | null;
  zipCode: string;
  country: string;
  isDefault: boolean;
}

interface ShippingMethod {
  id: string;
  name: string;
  description: string | null;
  price: number;
  estimatedDays: string;
  isActive: boolean;
}

export default function CheckoutPage() {
  const { cartItems, cartTotal, navigate, user, clearCart, language } = useStore();
  const lang = language;
  const formatPrice = (price: number) => {
    const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
    return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
  };

  function parseImages(imagesJson: string): string[] {
    try {
      const parsed = JSON.parse(imagesJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  // Step
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1 - Shipping
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [selectedShippingMethodId, setSelectedShippingMethodId] = useState<string>('');
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [isLoadingShipping, setIsLoadingShipping] = useState(false);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);

  // Dynamic delivery calculation
  const [deliveryInfo, setDeliveryInfo] = useState<{
    shippingCost: number;
    deliveryMode: string;
    freeDeliveryThreshold: number;
  }>({ shippingCost: 0, deliveryMode: 'PROVINCE', freeDeliveryThreshold: 250000 });

  // New address form
  const [newAddress, setNewAddress] = useState({
    label: '',
    firstName: '',
    lastName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: lang === 'fr' ? 'Madagascar' : 'Madagascar',
    isDefault: false,
  });
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>({});
  const [savingAddress, setSavingAddress] = useState(false);

  // Step 2 - Payment
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'mvola' | 'orange'>('card');
  const [mobileNumber, setMobileNumber] = useState('');
  const [mobileNumberError, setMobileNumberError] = useState('');

  // Step 3 - Review
  const [placingOrder, setPlacingOrder] = useState(false);

  // Coupon
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    type: string;
    value: number;
    discountAmount: number;
    freeShipping: boolean;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  // Step 4 - Confirmation
  const [orderNumber, setOrderNumber] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [confirmedPaymentMethod, setConfirmedPaymentMethod] = useState<'card' | 'mvola' | 'orange'>('card');
  const [confirmedMobileNumber, setConfirmedMobileNumber] = useState('');
  const [confirmedTotalAmount, setConfirmedTotalAmount] = useState(0);
  const [confirmedCartItems, setConfirmedCartItems] = useState<CartItemType[]>([]);
  const [confirmedSubtotal, setConfirmedSubtotal] = useState(0);
  const [confirmedShippingCost, setConfirmedShippingCost] = useState(0);
  const [confirmedDiscountAmount, setConfirmedDiscountAmount] = useState(0);
  const [copied, setCopied] = useState(false);

  // Récupère le numéro de paiement du vendeur principal depuis le panier
  // (fallback sur le numéro par défaut si non défini par le vendeur)
  const primarySeller = cartItems[0]?.product?.seller;
  const DEFAULT_PAYMENT_NUMBER = primarySeller?.paymentPhone?.trim() || '+261 38 75 164 80';
  const SELLER_WHATSAPP_NUMBER = primarySeller?.whatsappNumber?.trim() || '261387516480';
  const SELLER_SHOP_NAME = primarySeller?.shopName || 'MarketZone';

  // Steps config
  const STEPS = [
    { id: 1, label: t('checkout.shipping', lang), icon: MapPin },
    { id: 2, label: t('checkout.payment', lang), icon: CreditCard },
    { id: 3, label: t('checkout.review', lang), icon: ClipboardCheck },
    { id: 4, label: t('checkout.confirmation', lang), icon: CheckCircle2 },
  ];

  // Load addresses and shipping methods
  const loadAddresses = useCallback(async () => {
    setIsLoadingAddresses(true);
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/addresses', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAddresses(data.data);
        const defaultAddr = data.data.find((a: Address) => a.isDefault);
        if (defaultAddr) setSelectedAddressId(defaultAddr.id);
        else if (data.data.length > 0) setSelectedAddressId(data.data[0].id);
      }
    } catch {
      // silent
    } finally {
      setIsLoadingAddresses(false);
    }
  }, []);

  const loadShippingMethods = useCallback(async () => {
    setIsLoadingShipping(true);
    try {
      const res = await fetch('/api/shipping/methods');
      const data = await res.json();
      if (data.success && data.data) {
        setShippingMethods(data.data);
        if (data.data.length > 0) setSelectedShippingMethodId(data.data[0].id);
      }
    } catch {
      // silent
    } finally {
      setIsLoadingShipping(false);
    }
  }, []);

  // Calculate delivery cost dynamically based on selected address
  const calculateDelivery = useCallback(async (addressId: string) => {
    if (!addressId || cartItems.length === 0) return;
    try {
      const addr = addresses.find(a => a.id === addressId);
      if (!addr) return;

      // Get seller ID from cart
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const cartRes = await fetch('/api/cart', { credentials: 'include', headers });
      if (!cartRes.ok) throw new Error('Cart fetch failed');
      const cartData = await cartRes.json();

      if (cartData.success && cartData.data?.items?.length > 0) {
        const sellerId = cartData.data.items[0]?.product?.seller?.id;
        if (sellerId) {
          const deliveryRes = await fetch('/api/delivery/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sellerId,
              city: addr.city,
              province: addr.state,
              cartTotal,
            }),
          });
          if (!deliveryRes.ok) throw new Error('Delivery calculate failed');
          const deliveryData = await deliveryRes.json();
          if (deliveryData.success && deliveryData.data) {
            setDeliveryInfo({
              shippingCost: appliedCoupon?.freeShipping ? 0 : deliveryData.data.shippingCost,
              deliveryMode: appliedCoupon?.freeShipping ? 'FREE' : deliveryData.data.deliveryMode,
              freeDeliveryThreshold: deliveryData.data.freeDeliveryThreshold || 250000,
            });
          }
        }
      }
    } catch {
      // fallback - compute locally based on known thresholds
      setDeliveryInfo(prev => ({
        ...prev,
        shippingCost: appliedCoupon?.freeShipping ? 0 : (cartTotal >= prev.freeDeliveryThreshold ? 0 : 25000),
        deliveryMode: appliedCoupon?.freeShipping ? 'FREE' : (cartTotal >= prev.freeDeliveryThreshold ? 'FREE' : 'PROVINCE'),
      }));
    }
  }, [addresses, cartItems, cartTotal, appliedCoupon?.freeShipping]);

  // Recalculate delivery when address or cart changes
  useEffect(() => {
    if (selectedAddressId) {
      calculateDelivery(selectedAddressId);
    }
  }, [selectedAddressId, calculateDelivery]);

  useEffect(() => {
    if (!user) {
      toast.error(t('checkout.pleaseSignIn', lang));
      navigate('auth', { mode: 'login' });
      return;
    }
    loadAddresses();
    loadShippingMethods();
  }, [user, navigate, loadAddresses, loadShippingMethods, lang]);

  // Redirect if cart is empty (except on confirmation step)
  useEffect(() => {
    if (cartItems.length === 0 && currentStep !== 4) {
      navigate('cart');
    }
  }, [cartItems.length, currentStep, navigate]);

  // Computed values
  const shippingCost = appliedCoupon?.freeShipping
    ? 0
    : deliveryInfo.shippingCost;
  const deliveryMode = appliedCoupon?.freeShipping ? 'FREE' : deliveryInfo.deliveryMode;
  const freeDeliveryThreshold = deliveryInfo.freeDeliveryThreshold;
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const totalAmount = cartTotal - discountAmount + shippingCost;

  // Coupon handlers
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const token = localStorage.getItem('marketzone_auth_token');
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

  // Validation
  const validateAddress = () => {
    const errors: Record<string, string> = {};
    if (!newAddress.firstName.trim()) errors.firstName = t('checkout.firstNameRequired', lang);
    if (!newAddress.lastName.trim()) errors.lastName = t('checkout.lastNameRequired', lang);
    if (!newAddress.street.trim()) errors.street = t('checkout.streetRequired', lang);
    if (!newAddress.city.trim()) errors.city = t('checkout.cityRequired', lang);
    if (!newAddress.zipCode.trim()) errors.zipCode = t('checkout.zipCodeRequired', lang);
    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePayment = () => {
    if (paymentMethod === 'card') {
      const errors: Record<string, string> = {};
      const cleanCard = cardNumber.replace(/\s/g, '');
      if (!cleanCard || cleanCard.length < 16) errors.cardNumber = t('checkout.validCardRequired', lang);
      if (!cardExpiry || !/^\d{2}\/\d{2}$/.test(cardExpiry)) errors.cardExpiry = t('checkout.expiryFormat', lang);
      if (!cardCvv || cardCvv.length < 3) errors.cardCvv = t('checkout.validCvvRequired', lang);
      if (!cardName.trim()) errors.cardName = t('checkout.cardNameRequired', lang);
      setPaymentErrors(errors);
      return Object.keys(errors).length === 0;
    } else {
      // Mobile payment validation
      const digits = mobileNumber.replace(/\D/g, '');
      if (!mobileNumber.trim()) {
        setMobileNumberError(t('checkout.mobileNumberRequired', lang));
        return false;
      }
      if (digits.length < 10) {
        setMobileNumberError(t('checkout.invalidMobileNumber', lang));
        return false;
      }
      setMobileNumberError('');
      return true;
    }
  };

  // Handlers
  const handleSaveAddress = async () => {
    if (!validateAddress()) return;
    setSavingAddress(true);
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(newAddress),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(t('checkout.addressSaved', lang));
        await loadAddresses();
        if (data.data?.id) setSelectedAddressId(data.data.id);
        setShowNewAddressForm(false);
        setNewAddress({ label: '', firstName: '', lastName: '', phone: '', street: '', city: '', state: '', zipCode: '', country: 'Madagascar', isDefault: false });
      } else {
        toast.error(data.error || t('checkout.failedSaveAddress', lang));
      }
    } catch {
      toast.error(t('checkout.failedSaveAddress', lang));
    } finally {
      setSavingAddress(false);
    }
  };

  const handleStep1Next = () => {
    if (!selectedAddressId) {
      toast.error(t('checkout.selectAddressError', lang));
      return;
    }
    setCurrentStep(2);
  };

  const handleStep2Next = () => {
    if (!validatePayment()) return;
    setCurrentStep(3);
  };

  const handlePlaceOrder = async () => {
    setPlacingOrder(true);
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          shippingAddressId: selectedAddressId,
          paymentMethod: paymentMethod,
          mobileNumber: paymentMethod !== 'card' ? mobileNumber : undefined,
          couponCode: appliedCoupon?.code || undefined,
          deliveryMode: deliveryMode,
          shippingCost: shippingCost,
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setOrderNumber(data.data.orderNumber);
        const days = deliveryMode === 'VILLE' ? '3-5' : '5-7';
        setEstimatedDelivery(`${days} ${t('checkout.businessDays', lang)}`);
        setConfirmedPaymentMethod(paymentMethod);
        setConfirmedMobileNumber(paymentMethod !== 'card' ? mobileNumber : '');
        setConfirmedTotalAmount(totalAmount);
        setConfirmedCartItems([...cartItems]);
        setConfirmedSubtotal(cartTotal);
        setConfirmedShippingCost(shippingCost);
        setConfirmedDiscountAmount(discountAmount);
        clearCart();
        setCurrentStep(4);
        toast.success(t('checkout.orderSuccess', lang));
      } else {
        toast.error(data.error || t('common.error', lang));
      }
    } catch {
      toast.error(t('common.error', lang));
    } finally {
      setPlacingOrder(false);
    }
  };

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

  // Format card number with spaces
  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  // Format expiry
  const formatExpiry = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  // ====== STEP INDICATOR ======
  const StepIndicator = () => (
    <div className="mb-8">
      <div className="flex items-center justify-between max-w-2xl mx-auto">
        {STEPS.map((step, idx) => (
          <div key={step.id} className="flex items-center">
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => { if (currentStep > step.id) setCurrentStep(step.id); }}
                disabled={currentStep <= step.id}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  currentStep > step.id
                    ? 'bg-blue-600 text-white cursor-pointer hover:bg-blue-700'
                    : currentStep === step.id
                      ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                      : 'bg-muted text-muted-foreground'
                }`}
                aria-label={step.label}
              >
                {currentStep > step.id ? (
                  <CheckCircle2 className="size-5" />
                ) : (
                  <step.icon className="size-5" />
                )}
              </button>
              <span
                className={`text-xs mt-2 font-medium ${
                  currentStep >= step.id ? 'text-blue-600' : 'text-muted-foreground'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`h-0.5 w-12 md:w-24 mx-2 mt-[-1.25rem] ${
                  currentStep > step.id ? 'bg-blue-600' : 'bg-muted'
                }`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // ====== ORDER SUMMARY SIDEBAR ======
  const OrderSummarySidebar = () => (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{t('checkout.orderSummary', lang)}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="max-h-48 overflow-y-auto space-y-3 pr-1">
          {cartItems.map((item) => {
            const itemImages = parseImages(item.product.images);
            const unitPrice = item.variant?.price || item.product.price;
            return (
              <div key={item.id} className="flex gap-3">
                <div className="size-12 rounded-md overflow-hidden bg-muted flex-shrink-0 relative">
                  {itemImages[0] ? (
                    <img src={itemImages[0]} alt={item.product.name} className="size-full object-cover" />
                  ) : (
                    <ShoppingBag className="size-6 text-muted-foreground/30 m-auto" />
                  )}
                  <Badge className="absolute -top-1 -right-1 size-5 p-0 flex items-center justify-center text-[10px] bg-blue-600">
                    {item.quantity}
                  </Badge>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.product.name}</p>
                  {item.variant && <p className="text-xs text-muted-foreground">{item.variant.name}</p>}
                </div>
                <p className="text-sm font-medium flex-shrink-0">{formatPrice(unitPrice * item.quantity)}</p>
              </div>
            );
          })}
        </div>
        <Separator />
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('cart.subtotal', lang)}</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-blue-600">{t('cart.discount', lang)}</span>
              <span className="text-blue-600">-{formatPrice(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('cart.shipping', lang)}</span>
            <span>{shippingCost === 0 ? <span className="text-blue-600">{t('cart.free', lang)}</span> : formatPrice(shippingCost)}</span>
          </div>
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
        <div className="flex justify-between font-bold text-lg">
          <span>{t('cart.total', lang)}</span>
          <span>{formatPrice(totalAmount)}</span>
        </div>
      </CardContent>
    </Card>
  );


  // ====== STEP 1: SHIPPING ======
  const StepShipping = () => (
    <div className="space-y-6">
      {/* Saved Addresses */}
      <div>
        <h3 className="text-lg font-semibold mb-4">{t('checkout.shippingAddress', lang)}</h3>
        {isLoadingAddresses ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-6 animate-spin text-blue-600" />
          </div>
        ) : addresses.length > 0 ? (
          <RadioGroup value={selectedAddressId} onValueChange={setSelectedAddressId} className="space-y-3">
            {addresses.map((addr) => (
              <label
                key={addr.id}
                htmlFor={`addr-${addr.id}`}
                className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  selectedAddressId === addr.id
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-muted hover:border-blue-200'
                }`}
              >
                <RadioGroupItem value={addr.id} id={`addr-${addr.id}`} className="mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{addr.firstName} {addr.lastName}</span>
                    {addr.isDefault && (
                      <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700">{t('checkout.default', lang)}</Badge>
                    )}
                    {addr.label && (
                      <Badge variant="outline" className="text-xs">{addr.label}</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {addr.street}, {addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.zipCode}
                  </p>
                  {addr.phone && <p className="text-sm text-muted-foreground">{addr.phone}</p>}
                  <p className="text-sm text-muted-foreground">{addr.country}</p>
                </div>
              </label>
            ))}
          </RadioGroup>
        ) : (
          <p className="text-sm text-muted-foreground py-4">{t('checkout.noSavedAddresses', lang)}</p>
        )}
      </div>

      {/* Add New Address */}
      <Collapsible open={showNewAddressForm} onOpenChange={setShowNewAddressForm}>
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full border-dashed border-blue-300 text-blue-600 hover:bg-blue-50">
            <Plus className="size-4 mr-2" />
            {t('checkout.addAddress', lang)}
            {!showNewAddressForm && <ChevronDown className="size-4 ml-2" />}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('client.labelField', lang)}</Label>
                  <Input
                    placeholder={lang === 'fr' ? 'Maison' : 'Home'}
                    value={newAddress.label}
                    onChange={(e) => setNewAddress((p) => ({ ...p, label: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t('client.firstNameField', lang)} *</Label>
                  <Input
                    placeholder={lang === 'fr' ? 'Jean' : 'John'}
                    value={newAddress.firstName}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, firstName: e.target.value })); setAddressErrors((p) => ({ ...p, firstName: '' })); }}
                  />
                  {addressErrors.firstName && <p className="text-xs text-red-500">{addressErrors.firstName}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{t('client.lastNameField', lang)} *</Label>
                  <Input
                    placeholder={lang === 'fr' ? 'Dupont' : 'Doe'}
                    value={newAddress.lastName}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, lastName: e.target.value })); setAddressErrors((p) => ({ ...p, lastName: '' })); }}
                  />
                  {addressErrors.lastName && <p className="text-xs text-red-500">{addressErrors.lastName}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{t('client.phoneField', lang)}</Label>
                  <Input
                    placeholder="+33 6 12 34 56 78"
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>{t('client.streetField', lang)} *</Label>
                  <Input
                    placeholder={lang === 'fr' ? '123 Rue de la Paix' : '123 Main Street'}
                    value={newAddress.street}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, street: e.target.value })); setAddressErrors((p) => ({ ...p, street: '' })); }}
                  />
                  {addressErrors.street && <p className="text-xs text-red-500">{addressErrors.street}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{t('client.cityField', lang)} *</Label>
                  <Input
                    placeholder={lang === 'fr' ? 'Paris' : 'New York'}
                    value={newAddress.city}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, city: e.target.value })); setAddressErrors((p) => ({ ...p, city: '' })); }}
                  />
                  {addressErrors.city && <p className="text-xs text-red-500">{addressErrors.city}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{t('client.stateField', lang)}</Label>
                  <Input
                    placeholder={lang === 'fr' ? 'Analamanga' : 'Analamanga'}
                    value={newAddress.state}
                    onChange={(e) => setNewAddress((p) => ({ ...p, state: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t('client.zipCodeField', lang)} *</Label>
                  <Input
                    placeholder={lang === 'fr' ? '75001' : '10001'}
                    value={newAddress.zipCode}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, zipCode: e.target.value })); setAddressErrors((p) => ({ ...p, zipCode: '' })); }}
                  />
                  {addressErrors.zipCode && <p className="text-xs text-red-500">{addressErrors.zipCode}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{t('client.countryField', lang)}</Label>
                  <Input
                    value={newAddress.country}
                    onChange={(e) => setNewAddress((p) => ({ ...p, country: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="default-addr"
                  checked={newAddress.isDefault}
                  onCheckedChange={(v) => setNewAddress((p) => ({ ...p, isDefault: v as boolean }))}
                />
                <Label htmlFor="default-addr" className="text-sm font-normal cursor-pointer">
                  {t('checkout.saveAsDefault', lang)}
                </Label>
              </div>
              <Button
                onClick={handleSaveAddress}
                disabled={savingAddress}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {savingAddress ? <Loader2 className="size-4 animate-spin mr-2" /> : <Plus className="size-4 mr-2" />}
                {t('checkout.saveAddress', lang)}
              </Button>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Delivery Mode */}
      <div>
        <h3 className="text-lg font-semibold mb-4">{t('checkout.shippingMethod', lang)}</h3>
        {!selectedAddressId ? (
          <p className="text-sm text-muted-foreground py-4">
            {lang === 'fr' ? "Sélectionnez une adresse pour voir les frais de livraison" : "Select an address to see delivery fees"}
          </p>
        ) : shippingCost === 0 && deliveryMode === 'FREE' ? (
          <div className="p-4 rounded-lg border-2 border-green-200 bg-green-50/50">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center size-10 rounded-full bg-green-100">
                <Truck className="size-5 text-green-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-green-800">
                  {lang === 'fr' ? 'Livraison gratuite' : 'Free delivery'}
                </p>
                <p className="text-sm text-green-600">
                  {lang === 'fr'
                    ? `Votre commande dépasse ${formatPrice(freeDeliveryThreshold)} — livraison offerte !`
                    : `Your order exceeds ${formatPrice(freeDeliveryThreshold)} — free delivery!`}
                </p>
              </div>
              <span className="font-semibold text-green-600">{t('cart.free', lang)}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Current delivery mode */}
            <div className={`p-4 rounded-lg border-2 ${
              deliveryMode === 'VILLE'
                ? 'border-blue-200 bg-blue-50/50'
                : 'border-orange-200 bg-orange-50/50'
            }`}>
              <div className="flex items-center gap-4">
                <div className={`flex items-center justify-center size-10 rounded-full ${
                  deliveryMode === 'VILLE' ? 'bg-blue-100' : 'bg-orange-100'
                }`}>
                  <Truck className={`size-5 ${deliveryMode === 'VILLE' ? 'text-blue-600' : 'text-orange-600'}`} />
                </div>
                <div className="flex-1">
                  <p className={`font-medium ${deliveryMode === 'VILLE' ? 'text-blue-800' : 'text-orange-800'}`}>
                    {deliveryMode === 'VILLE'
                      ? (lang === 'fr' ? 'Livraison en ville' : 'City delivery')
                      : (lang === 'fr' ? 'Livraison en province' : 'Province delivery')}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {deliveryMode === 'VILLE'
                      ? (lang === 'fr' ? 'Même ville que le boutique' : 'Same city as the shop')
                      : (lang === 'fr' ? 'Hors de la ville du boutique' : 'Outside the shop city')}
                    {' · 3-7 '}{t('checkout.businessDays', lang)}
                  </p>
                  {shippingCost > 0 && cartTotal < freeDeliveryThreshold && (
                    <p className="text-xs text-blue-600 mt-1">
                      <Truck className="size-3 inline mr-1" />
                      {lang === 'fr'
                        ? `Livraison gratuite dès ${formatPrice(freeDeliveryThreshold)}`
                        : `Free delivery from ${formatPrice(freeDeliveryThreshold)}`}
                    </p>
                  )}
                </div>
                <span className="font-semibold">
                  {formatPrice(shippingCost)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button onClick={handleStep1Next} className="bg-blue-600 hover:bg-blue-700 text-white">
          {t('checkout.continueToPayment', lang)}
          <ArrowRight className="size-4 ml-2" />
        </Button>
      </div>
    </div>
  );

  // ====== STEP 2: PAYMENT ======
  const StepPayment = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">{t('checkout.paymentInfo', lang)}</h3>

      {/* Payment Method Selector */}
      <div>
        <Label className="text-sm font-medium mb-3 block">{t('checkout.selectPaymentMethod', lang)}</Label>
        <RadioGroup value={paymentMethod} onValueChange={(v) => { setPaymentMethod(v as 'card' | 'mvola' | 'orange'); setMobileNumberError(''); setPaymentErrors({}); }} className="space-y-3">
          {/* Credit Card Option */}
          <label
            htmlFor="pay-card"
            className={`flex items-center gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all ${
              paymentMethod === 'card'
                ? 'border-blue-600 bg-blue-50/50'
                : 'border-muted hover:border-blue-200'
            }`}
          >
            <RadioGroupItem value="card" id="pay-card" />
            <div className="flex items-center justify-center size-10 rounded-full bg-slate-100">
              <CreditCard className="size-5 text-slate-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium">{t('checkout.creditCard', lang)}</p>
              <p className="text-xs text-muted-foreground">{t('checkout.payWithCard', lang)}</p>
            </div>
          </label>

          {/* MVola Option */}
          <label
            htmlFor="pay-mvola"
            className={`flex items-center gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all ${
              paymentMethod === 'mvola'
                ? 'border-blue-600 bg-blue-50/50'
                : 'border-muted hover:border-blue-200'
            }`}
          >
            <RadioGroupItem value="mvola" id="pay-mvola" />
            <div className="flex items-center justify-center size-10 rounded-full bg-blue-100">
              <Phone className="size-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-blue-700">{t('checkout.mvola', lang)}</p>
              <p className="text-xs text-muted-foreground">{t('checkout.payWithMvola', lang)}</p>
            </div>
          </label>

          {/* Orange Money Option */}
          <label
            htmlFor="pay-orange"
            className={`flex items-center gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all ${
              paymentMethod === 'orange'
                ? 'border-orange-500 bg-orange-50/50'
                : 'border-muted hover:border-orange-200'
            }`}
          >
            <RadioGroupItem value="orange" id="pay-orange" />
            <div className="flex items-center justify-center size-10 rounded-full bg-orange-100">
              <Phone className="size-5 text-orange-500" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-orange-600">{t('checkout.orangeMoney', lang)}</p>
              <p className="text-xs text-muted-foreground">{t('checkout.payWithOrange', lang)}</p>
            </div>
          </label>
        </RadioGroup>
      </div>

      {/* Credit Card Form */}
      {paymentMethod === 'card' && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="card-number">{t('checkout.cardNumber', lang)}</Label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="card-number"
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => { setCardNumber(formatCardNumber(e.target.value)); setPaymentErrors((p) => ({ ...p, cardNumber: '' })); }}
                  className="pl-10"
                  maxLength={19}
                />
              </div>
              {paymentErrors.cardNumber && <p className="text-xs text-red-500">{paymentErrors.cardNumber}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="card-expiry">{t('checkout.expiryDate', lang)}</Label>
                <Input
                  id="card-expiry"
                  placeholder="MM/YY"
                  value={cardExpiry}
                  onChange={(e) => { setCardExpiry(formatExpiry(e.target.value)); setPaymentErrors((p) => ({ ...p, cardExpiry: '' })); }}
                  maxLength={5}
                />
                {paymentErrors.cardExpiry && <p className="text-xs text-red-500">{paymentErrors.cardExpiry}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="card-cvv">{t('checkout.cvv', lang)}</Label>
                <Input
                  id="card-cvv"
                  placeholder="123"
                  value={cardCvv}
                  onChange={(e) => { setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4)); setPaymentErrors((p) => ({ ...p, cardCvv: '' })); }}
                  maxLength={4}
                  type="password"
                />
                {paymentErrors.cardCvv && <p className="text-xs text-red-500">{paymentErrors.cardCvv}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="card-name">{t('checkout.cardholderName', lang)}</Label>
              <Input
                id="card-name"
                placeholder={lang === 'fr' ? 'Jean Dupont' : 'John Doe'}
                value={cardName}
                onChange={(e) => { setCardName(e.target.value); setPaymentErrors((p) => ({ ...p, cardName: '' })); }}
              />
              {paymentErrors.cardName && <p className="text-xs text-red-500">{paymentErrors.cardName}</p>}
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Lock className="size-4 text-blue-600" />
              <span className="text-xs text-muted-foreground">{t('checkout.paymentEncrypted', lang)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* MVola Form */}
      {paymentMethod === 'mvola' && (
        <Card className="border-blue-200">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex items-center justify-center size-10 rounded-full bg-blue-100">
                <Phone className="size-5 text-blue-600" />
              </div>
              <div>
                <p className="font-semibold text-blue-700">{t('checkout.mvola', lang)}</p>
                <p className="text-xs text-muted-foreground">{t('checkout.payWithMvola', lang)}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mvola-number">{t('checkout.mobileNumber', lang)}</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-blue-500" />
                <Input
                  id="mvola-number"
                  type="tel"
                  placeholder="034 XX XXX XX"
                  value={mobileNumber}
                  onChange={(e) => { setMobileNumber(e.target.value); setMobileNumberError(''); }}
                  className="pl-10 border-blue-200 focus:border-blue-500"
                  maxLength={15}
                  inputMode="tel"
                />
              </div>
              {mobileNumberError && <p className="text-xs text-red-500">{mobileNumberError}</p>}
            </div>
            <div className="flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 p-3">
              <AlertCircle className="size-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-amber-800">{t('checkout.manualPaymentNote', lang)}</p>
                <p className="text-xs text-amber-700 mt-0.5">{t('checkout.manualPaymentNoteDesc', lang)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-md bg-blue-50 p-3">
              <MessageCircle className="size-4 text-blue-600 flex-shrink-0" />
              <span className="text-xs text-blue-700">{t('checkout.smsConfirmation', lang)}</span>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Lock className="size-4 text-blue-600" />
              <span className="text-xs text-muted-foreground">{t('checkout.paymentEncrypted', lang)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Orange Money Form */}
      {paymentMethod === 'orange' && (
        <Card className="border-orange-200">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex items-center justify-center size-10 rounded-full bg-orange-100">
                <Phone className="size-5 text-orange-500" />
              </div>
              <div>
                <p className="font-semibold text-orange-600">{t('checkout.orangeMoney', lang)}</p>
                <p className="text-xs text-muted-foreground">{t('checkout.payWithOrange', lang)}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="orange-number">{t('checkout.mobileNumber', lang)}</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-orange-400" />
                <Input
                  id="orange-number"
                  type="tel"
                  placeholder="032 XX XXX XX"
                  value={mobileNumber}
                  onChange={(e) => { setMobileNumber(e.target.value); setMobileNumberError(''); }}
                  className="pl-10 border-orange-200 focus:border-orange-500"
                  maxLength={15}
                  inputMode="tel"
                />
              </div>
              {mobileNumberError && <p className="text-xs text-red-500">{mobileNumberError}</p>}
            </div>
            <div className="flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 p-3">
              <AlertCircle className="size-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-amber-800">{t('checkout.manualPaymentNote', lang)}</p>
                <p className="text-xs text-amber-700 mt-0.5">{t('checkout.manualPaymentNoteDesc', lang)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-md bg-orange-50 p-3">
              <MessageCircle className="size-4 text-orange-500 flex-shrink-0" />
              <span className="text-xs text-orange-700">{t('checkout.smsConfirmation', lang)}</span>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Lock className="size-4 text-orange-500" />
              <span className="text-xs text-muted-foreground">{t('checkout.paymentEncrypted', lang)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setCurrentStep(1)}>
          <ArrowLeft className="size-4 mr-2" />
          {t('checkout.backToShipping', lang)}
        </Button>
        <Button onClick={handleStep2Next} className="bg-blue-600 hover:bg-blue-700 text-white">
          {t('checkout.reviewOrder', lang)}
          <ArrowRight className="size-4 ml-2" />
        </Button>
      </div>
    </div>
  );

  // ====== STEP 3: REVIEW ======
  const StepReview = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">{t('checkout.reviewYourOrder', lang)}</h3>

      {/* Shipping Address */}
      {selectedAddress && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-sm text-muted-foreground mb-1">{t('checkout.shippingAddress', lang)}</p>
                <p className="font-medium">{selectedAddress.firstName} {selectedAddress.lastName}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedAddress.street}, {selectedAddress.city}{selectedAddress.state ? `, ${selectedAddress.state}` : ''} {selectedAddress.zipCode}
                </p>
                <p className="text-sm text-muted-foreground">{selectedAddress.country}</p>
              </div>
              <Button variant="ghost" size="sm" className="text-blue-600" onClick={() => setCurrentStep(1)}>
                {t('common.edit', lang)}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Shipping Method */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-sm text-muted-foreground mb-1">{t('checkout.shippingMethod', lang)}</p>
              <p className="font-medium">
                {deliveryMode === 'FREE'
                  ? (lang === 'fr' ? 'Livraison gratuite' : 'Free delivery')
                  : deliveryMode === 'VILLE'
                    ? (lang === 'fr' ? 'Livraison en ville' : 'City delivery')
                    : (lang === 'fr' ? 'Livraison en province' : 'Province delivery')}
              </p>
              <p className="text-sm text-muted-foreground">
                {deliveryMode === 'VILLE' ? '3-5' : '5-7'} {t('checkout.businessDays', lang)} · {shippingCost === 0 ? t('cart.free', lang) : formatPrice(shippingCost)}
              </p>
            </div>
            <Button variant="ghost" size="sm" className="text-blue-600" onClick={() => setCurrentStep(1)}>
              {t('common.edit', lang)}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payment Method */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-sm text-muted-foreground mb-1">{t('checkout.payment', lang)}</p>
              <p className="font-medium">
                {paymentMethod === 'card' && t('checkout.creditCard', lang)}
                {paymentMethod === 'mvola' && t('checkout.mvola', lang)}
                {paymentMethod === 'orange' && t('checkout.orangeMoney', lang)}
              </p>
              <p className="text-sm text-muted-foreground">
                {paymentMethod === 'card' && (
                  <>•••• •••• •••• {cardNumber.replace(/\s/g, '').slice(-4)}</>
                )}
                {paymentMethod === 'mvola' && (
                  <span className="flex items-center gap-1">
                    <Phone className="size-3 text-blue-600" />
                    {mobileNumber.slice(0, -3).replace(/\d/g, '•')}{mobileNumber.slice(-3)}
                  </span>
                )}
                {paymentMethod === 'orange' && (
                  <span className="flex items-center gap-1">
                    <Phone className="size-3 text-orange-500" />
                    {mobileNumber.slice(0, -3).replace(/\d/g, '•')}{mobileNumber.slice(-3)}
                  </span>
                )}
              </p>
            </div>
            <Button variant="ghost" size="sm" className="text-blue-600" onClick={() => setCurrentStep(2)}>
              {t('common.edit', lang)}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Order Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t('checkout.orderItemsCount', lang).replace('{n}', String(cartItems.length))}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {cartItems.map((item) => {
            const itemImages = parseImages(item.product.images);
            const unitPrice = item.variant?.price || item.product.price;
            return (
              <div key={item.id} className="flex gap-3">
                <div className="size-14 rounded-md overflow-hidden bg-muted flex-shrink-0">
                  {itemImages[0] ? (
                    <img src={itemImages[0]} alt={item.product.name} className="size-full object-cover" />
                  ) : (
                    <ShoppingBag className="size-6 text-muted-foreground/30 m-auto" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.product.name}</p>
                  {item.variant && <p className="text-xs text-muted-foreground">{item.variant.name}</p>}
                  <p className="text-xs text-muted-foreground">{t('checkout.qty', lang)}: {item.quantity} × {formatPrice(unitPrice)}</p>
                </div>
                <p className="text-sm font-medium flex-shrink-0">{formatPrice(unitPrice * item.quantity)}</p>
              </div>
            );
          })}
          <Separator />
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('cart.subtotal', lang)}</span>
              <span>{formatPrice(cartTotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-blue-600">{t('cart.discount', lang)}</span>
                <span className="text-blue-600">-{formatPrice(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('cart.shipping', lang)}</span>
              <span>{shippingCost === 0 ? <span className="text-blue-600">{t('cart.free', lang)}</span> : formatPrice(shippingCost)}</span>
            </div>

            {/* Coupon Code in Review */}
            {!appliedCoupon && (
              <>
                <Separator className="my-2" />
                <div className="flex gap-2">
                  <Input
                    placeholder={t('cart.couponCode', lang)}
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="text-sm h-9"
                    onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || !couponCode.trim()}
                    className="border-blue-200 text-blue-600 hover:bg-blue-50 h-9"
                  >
                    {couponLoading ? <Loader2 className="size-3 animate-spin" /> : t('cart.applyCoupon', lang)}
                  </Button>
                </div>
              </>
            )}
            {appliedCoupon && (
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  <Tag className="size-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-700">{appliedCoupon.code}</span>
                  <span className="text-xs text-blue-600">(-{formatPrice(discountAmount)})</span>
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
            )}

            <Separator />
            <div className="flex justify-between font-bold text-lg pt-1">
              <span>{t('cart.total', lang)}</span>
              <span>{formatPrice(totalAmount)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setCurrentStep(2)}>
          <ArrowLeft className="size-4 mr-2" />
          {t('checkout.backToPayment', lang)}
        </Button>
        <Button
          onClick={handlePlaceOrder}
          disabled={placingOrder}
          className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-8 text-base"
        >
          {placingOrder ? (
            <Loader2 className="size-4 animate-spin mr-2" />
          ) : (
            <Lock className="size-4 mr-2" />
          )}
          {t('checkout.placeOrder', lang)} — {formatPrice(totalAmount)}
        </Button>
      </div>
    </div>
  );

  // ====== STEP 4: CONFIRMATION ======
  const StepConfirmation = () => {
    const isMobilePayment = confirmedPaymentMethod === 'mvola' || confirmedPaymentMethod === 'orange';
    const paymentMethodName = confirmedPaymentMethod === 'mvola'
      ? t('checkout.mvola', lang)
      : confirmedPaymentMethod === 'orange'
        ? t('checkout.orangeMoney', lang)
        : t('checkout.creditCard', lang);

    // Build WhatsApp message with invoice
    const invoiceMessage = isMobilePayment
      ? encodeURIComponent(
          `🧾 *${SELLER_SHOP_NAME} - Facture*\n\n` +
          `📋 Commande: ${orderNumber}\n` +
          `💰 Montant: ${formatPrice(confirmedTotalAmount)}\n` +
          `📱 Paiement: ${paymentMethodName}\n` +
          `📞 Mon numéro: ${confirmedMobileNumber}\n\n` +
          `Je souhaite payer ma commande via ${paymentMethodName}.\n` +
          `Merci de confirmer la réception du paiement. 🙏`
        )
      : '';

    const whatsappLink = `https://wa.me/${SELLER_WHATSAPP_NUMBER.replace(/\D/g, '')}?text=${invoiceMessage}`;

    const handleCopyNumber = () => {
      navigator.clipboard.writeText(DEFAULT_PAYMENT_NUMBER.replace(/\s/g, ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="py-8 max-w-2xl mx-auto">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-100 mb-6 animate-bounce">
            <CheckCircle2 className="size-10 text-blue-600" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">{t('checkout.orderPlacedSuccess', lang)}</h2>
          <p className="text-muted-foreground">{t('checkout.thankYouPurchase', lang)}</p>
        </div>

        {/* Order Info Card */}
        <Card className="mb-6">
          <CardContent className="p-6 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t('checkout.orderNumberLabel', lang)}</span>
              <span className="font-mono font-semibold text-blue-600">{orderNumber}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t('checkout.estimatedDeliveryLabel', lang)}</span>
              <span className="font-medium">{estimatedDelivery || `5-7 ${t('checkout.businessDays', lang)}`}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t('checkout.paymentStatusLabel', lang)}</span>
              {isMobilePayment ? (
                <Badge className="bg-amber-100 text-amber-700">
                  <Clock className="size-3 mr-1" />
                  {t('checkout.awaitingPayment', lang)}
                </Badge>
              ) : (
                <Badge className="bg-blue-100 text-blue-700">{t('checkout.processing', lang)}</Badge>
              )}
            </div>
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t('checkout.paymentMethodLabel', lang)}</span>
              <span className="font-medium flex items-center gap-1.5">
                {confirmedPaymentMethod === 'mvola' && <Phone className="size-3.5 text-blue-600" />}
                {confirmedPaymentMethod === 'orange' && <Phone className="size-3.5 text-orange-500" />}
                {confirmedPaymentMethod === 'card' && <CreditCard className="size-3.5" />}
                {paymentMethodName}
              </span>
            </div>
            {isMobilePayment && confirmedMobileNumber && (
              <>
                <Separator />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('checkout.yourMobileNumber', lang)}</span>
                  <span className="font-medium">{confirmedMobileNumber}</span>
                </div>
              </>
            )}
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>{t('cart.total', lang)}</span>
              <span className="text-blue-600 text-lg">{formatPrice(confirmedTotalAmount)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Mobile Payment Instructions - ONLY for Mvola/Orange */}
        {isMobilePayment && (
          <Card className={`mb-6 border-2 ${confirmedPaymentMethod === 'mvola' ? 'border-blue-300 bg-blue-50/30' : 'border-orange-300 bg-orange-50/30'}`}>
            <CardContent className="p-6">
              {/* Header */}
              <div className="flex items-center gap-3 mb-5">
                <div className={`flex items-center justify-center size-12 rounded-full ${confirmedPaymentMethod === 'mvola' ? 'bg-blue-100' : 'bg-orange-100'}`}>
                  <AlertCircle className={`size-6 ${confirmedPaymentMethod === 'mvola' ? 'text-blue-600' : 'text-orange-500'}`} />
                </div>
                <div>
                  <h3 className="font-bold text-lg">{t('checkout.paymentInstructions', lang)}</h3>
                  <p className="text-sm text-muted-foreground">{t('checkout.paymentInstructionsDesc', lang)}</p>
                </div>
              </div>

              {/* Step-by-step instructions */}
              <div className="space-y-4 mb-6">
                <div className="flex gap-3">
                  <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${confirmedPaymentMethod === 'mvola' ? 'bg-blue-600 text-white' : 'bg-orange-500 text-white'}`}>
                    1
                  </div>
                  <div>
                    <p className="font-medium text-sm">{t('checkout.step1Title', lang)}</p>
                    <p className="text-xs text-muted-foreground">{t('checkout.step1Desc', lang)}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${confirmedPaymentMethod === 'mvola' ? 'bg-blue-600 text-white' : 'bg-orange-500 text-white'}`}>
                    2
                  </div>
                  <div>
                    <p className="font-medium text-sm">{t('checkout.step2Title', lang)}</p>
                    <p className="text-xs text-muted-foreground">{t('checkout.step2Desc', lang)}</p>
                    {/* Payment number display */}
                    <div className={`mt-2 flex items-center gap-2 p-3 rounded-lg border ${confirmedPaymentMethod === 'mvola' ? 'bg-blue-50 border-blue-200' : 'bg-orange-50 border-orange-200'}`}>
                      <Phone className={`size-4 ${confirmedPaymentMethod === 'mvola' ? 'text-blue-600' : 'text-orange-500'}`} />
                      <span className="font-mono font-bold text-base flex-1">{DEFAULT_PAYMENT_NUMBER}</span>
                      <button
                        onClick={handleCopyNumber}
                        className={`p-1.5 rounded-md transition-colors ${copied ? 'bg-blue-200' : 'bg-white hover:bg-gray-100'}`}
                        title={t('checkout.copyNumber', lang)}
                      >
                        {copied ? <Check className="size-3.5 text-blue-600" /> : <Copy className="size-3.5 text-muted-foreground" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${confirmedPaymentMethod === 'mvola' ? 'bg-blue-600 text-white' : 'bg-orange-500 text-white'}`}>
                    3
                  </div>
                  <div>
                    <p className="font-medium text-sm">{t('checkout.step3Title', lang)}</p>
                    <p className="text-xs text-muted-foreground">{t('checkout.step3Desc', lang)}</p>
                  </div>
                </div>
              </div>

              {/* Amount to pay */}
              <div className={`p-4 rounded-lg border-2 mb-5 ${confirmedPaymentMethod === 'mvola' ? 'border-blue-300 bg-blue-50' : 'border-orange-300 bg-orange-50'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-medium">{t('checkout.amountToPay', lang)}</span>
                  <span className="text-2xl font-bold text-blue-600">{formatPrice(confirmedTotalAmount)}</span>
                </div>
              </div>

              {/* WhatsApp CTA Button */}
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button
                  className={`w-full text-white font-semibold text-base py-6 ${confirmedPaymentMethod === 'mvola' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-orange-500 hover:bg-orange-600'}`}
                >
                  <MessageCircle className="size-5 mr-2" />
                  {t('checkout.payViaWhatsApp', lang)}
                </Button>
              </a>
              <p className="text-xs text-center text-muted-foreground mt-2">{t('checkout.whatsappNote', lang)}</p>
            </CardContent>
          </Card>
        )}

        {/* Invoice / Receipt Card - shown for ALL payment methods */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-blue-600" />
              <CardTitle className="text-base">{t('checkout.invoiceTitle', lang)}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <div className="border rounded-lg p-4 space-y-3">
              <div className="text-center pb-3 border-b">
                <h4 className="font-bold text-lg">MarketZone</h4>
                <p className="text-xs text-muted-foreground">{t('checkout.invoiceSubtitle', lang)}</p>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('checkout.invoiceOrderNumber', lang)}</span>
                  <span className="font-mono font-semibold">{orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('checkout.invoiceDate', lang)}</span>
                  <span>{new Date().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('checkout.invoiceCustomer', lang)}</span>
                  <span>{user?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('checkout.invoicePaymentMethod', lang)}</span>
                  <span>{paymentMethodName}</span>
                </div>
                {confirmedMobileNumber && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('checkout.invoicePhone', lang)}</span>
                    <span>{confirmedMobileNumber}</span>
                  </div>
                )}
              </div>
              {isMobilePayment && (
                <>
                  <Separator />
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('checkout.invoiceDestination', lang)}</span>
                      <span className="font-mono">{DEFAULT_PAYMENT_NUMBER}</span>
                    </div>
                  </div>
                </>
              )}
              <Separator />
              <div className="flex justify-between font-bold text-lg pt-1">
                <span>{t('checkout.amountToPay', lang)}</span>
                <span className="text-blue-600">{formatPrice(confirmedTotalAmount)}</span>
              </div>
              <div className="text-center pt-2 border-t">
                <p className="text-xs text-muted-foreground italic">{t('checkout.invoiceFooter', lang)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <InvoiceDownload
            order={{
              orderNumber,
              date: new Date().toISOString(),
              customerName: user?.name || '',
              items: confirmedCartItems.map(item => ({
                name: item.product.name,
                variantName: item.variant?.name,
                quantity: item.quantity,
                unitPrice: item.variant?.price || item.product.price,
                totalPrice: (item.variant?.price || item.product.price) * item.quantity,
              })),
              subtotal: confirmedSubtotal,
              shippingCost: confirmedShippingCost,
              taxAmount: 0,
              discountAmount: confirmedDiscountAmount,
              totalAmount: confirmedTotalAmount,
              paymentMethod: paymentMethodName,
              shippingAddress: selectedAddress ? JSON.stringify(selectedAddress) : undefined,
            }}
            language={lang}
          />
          <Button
            onClick={() => navigate('client-dashboard')}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Package className="size-4 mr-2" />
            {t('checkout.viewOrders', lang)}
          </Button>
          <Button variant="outline" onClick={() => navigate('home')}>
            {t('cart.continueShopping', lang)}
          </Button>
        </div>
      </div>
    );
  };

  // ====== MAIN RENDER ======
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Breadcrumb-like header */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <button onClick={() => navigate('cart')} className="hover:text-blue-600 transition-colors">
          {t('nav.cart', lang)}
        </button>
        <ChevronRight className="size-3" />
        <span className="text-foreground font-medium">{t('checkout.title', lang)}</span>
      </div>

      <StepIndicator />

      {currentStep === 4 ? (
        <StepConfirmation />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {currentStep === 1 && <StepShipping />}
            {currentStep === 2 && <StepPayment />}
            {currentStep === 3 && <StepReview />}
          </div>
          <div className="lg:col-span-1">
            <div className="sticky top-4">
              <OrderSummarySidebar />
              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground justify-center">
                <ShieldCheck className="size-3 text-blue-600" />
                <span>{t('checkout.secureEncryption', lang)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
