'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore, CartItemType } from '@/store/useStore';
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
} from 'lucide-react';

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

function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
}

function parseImages(imagesJson: string): string[] {
  try {
    const parsed = JSON.parse(imagesJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const STEPS = [
  { id: 1, label: 'Shipping', icon: MapPin },
  { id: 2, label: 'Payment', icon: CreditCard },
  { id: 3, label: 'Review', icon: ClipboardCheck },
  { id: 4, label: 'Confirmation', icon: CheckCircle2 },
];

export default function CheckoutPage() {
  const { cartItems, cartTotal, navigate, user, clearCart } = useStore();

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
    country: 'France',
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

  // Step 3 - Review
  const [placingOrder, setPlacingOrder] = useState(false);

  // Step 4 - Confirmation
  const [orderNumber, setOrderNumber] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');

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

  useEffect(() => {
    if (!user) {
      toast.error('Please sign in to checkout');
      navigate('auth', { mode: 'login' });
      return;
    }
    loadAddresses();
    loadShippingMethods();
  }, [user, navigate, loadAddresses, loadShippingMethods]);

  // Redirect if cart is empty (except on confirmation step)
  useEffect(() => {
    if (cartItems.length === 0 && currentStep !== 4) {
      navigate('cart');
    }
  }, [cartItems.length, currentStep, navigate]);

  // Computed values
  const selectedShippingMethod = shippingMethods.find((m) => m.id === selectedShippingMethodId);
  const shippingCost = selectedShippingMethod?.price || 0;
  const taxAmount = cartTotal * 0.2;
  const totalAmount = cartTotal + shippingCost + taxAmount;

  // Validation
  const validateAddress = () => {
    const errors: Record<string, string> = {};
    if (!newAddress.firstName.trim()) errors.firstName = 'First name is required';
    if (!newAddress.lastName.trim()) errors.lastName = 'Last name is required';
    if (!newAddress.street.trim()) errors.street = 'Street is required';
    if (!newAddress.city.trim()) errors.city = 'City is required';
    if (!newAddress.zipCode.trim()) errors.zipCode = 'Zip code is required';
    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePayment = () => {
    const errors: Record<string, string> = {};
    const cleanCard = cardNumber.replace(/\s/g, '');
    if (!cleanCard || cleanCard.length < 16) errors.cardNumber = 'Valid card number is required';
    if (!cardExpiry || !/^\d{2}\/\d{2}$/.test(cardExpiry)) errors.cardExpiry = 'Use MM/YY format';
    if (!cardCvv || cardCvv.length < 3) errors.cardCvv = 'Valid CVV is required';
    if (!cardName.trim()) errors.cardName = 'Cardholder name is required';
    setPaymentErrors(errors);
    return Object.keys(errors).length === 0;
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
        toast.success('Address saved');
        await loadAddresses();
        if (data.data?.id) setSelectedAddressId(data.data.id);
        setShowNewAddressForm(false);
        setNewAddress({ label: '', firstName: '', lastName: '', phone: '', street: '', city: '', state: '', zipCode: '', country: 'France', isDefault: false });
      } else {
        toast.error(data.error || 'Failed to save address');
      }
    } catch {
      toast.error('Failed to save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleStep1Next = () => {
    if (!selectedAddressId) {
      toast.error('Please select a shipping address');
      return;
    }
    if (!selectedShippingMethodId) {
      toast.error('Please select a shipping method');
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
          shippingMethodId: selectedShippingMethodId,
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setOrderNumber(data.data.orderNumber);
        const method = shippingMethods.find((m) => m.id === selectedShippingMethodId);
        const days = method?.estimatedDays || '5-7';
        setEstimatedDelivery(`${days} business days`);
        clearCart();
        setCurrentStep(4);
        toast.success('Order placed successfully!');
      } else {
        toast.error(data.error || 'Failed to place order');
      }
    } catch {
      toast.error('Failed to place order');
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
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  currentStep > step.id
                    ? 'bg-emerald-600 text-white'
                    : currentStep === step.id
                      ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {currentStep > step.id ? (
                  <CheckCircle2 className="size-5" />
                ) : (
                  <step.icon className="size-5" />
                )}
              </div>
              <span
                className={`text-xs mt-2 font-medium ${
                  currentStep >= step.id ? 'text-emerald-600' : 'text-muted-foreground'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`h-0.5 w-12 md:w-24 mx-2 mt-[-1.25rem] ${
                  currentStep > step.id ? 'bg-emerald-600' : 'bg-muted'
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
        <CardTitle className="text-base">Order Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="max-h-48 overflow-y-auto space-y-3 pr-1">
          {cartItems.map((item) => {
            const images = parseImages(item.product.images);
            const unitPrice = item.variant?.price || item.product.price;
            return (
              <div key={item.id} className="flex gap-3">
                <div className="size-12 rounded-md overflow-hidden bg-muted flex-shrink-0 relative">
                  {images[0] ? (
                    <img src={images[0]} alt={item.product.name} className="size-full object-cover" />
                  ) : (
                    <ShoppingBag className="size-6 text-muted-foreground/30 m-auto" />
                  )}
                  <Badge className="absolute -top-1 -right-1 size-5 p-0 flex items-center justify-center text-[10px] bg-emerald-600">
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
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span>{shippingCost === 0 ? <span className="text-emerald-600">Free</span> : formatPrice(shippingCost)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax (20%)</span>
            <span>{formatPrice(taxAmount)}</span>
          </div>
        </div>
        <Separator />
        <div className="flex justify-between font-bold text-lg">
          <span>Total</span>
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
        <h3 className="text-lg font-semibold mb-4">Shipping Address</h3>
        {isLoadingAddresses ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-6 animate-spin text-emerald-600" />
          </div>
        ) : addresses.length > 0 ? (
          <RadioGroup value={selectedAddressId} onValueChange={setSelectedAddressId} className="space-y-3">
            {addresses.map((addr) => (
              <label
                key={addr.id}
                htmlFor={`addr-${addr.id}`}
                className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  selectedAddressId === addr.id
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-muted hover:border-emerald-200'
                }`}
              >
                <RadioGroupItem value={addr.id} id={`addr-${addr.id}`} className="mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{addr.firstName} {addr.lastName}</span>
                    {addr.isDefault && (
                      <Badge variant="secondary" className="text-xs bg-emerald-100 text-emerald-700">Default</Badge>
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
          <p className="text-sm text-muted-foreground py-4">No saved addresses. Add one below.</p>
        )}
      </div>

      {/* Add New Address */}
      <Collapsible open={showNewAddressForm} onOpenChange={setShowNewAddressForm}>
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full border-dashed border-emerald-300 text-emerald-600 hover:bg-emerald-50">
            <Plus className="size-4 mr-2" />
            Add New Address
            {!showNewAddressForm && <ChevronDown className="size-4 ml-2" />}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Label (e.g. Home, Office)</Label>
                  <Input
                    placeholder="Home"
                    value={newAddress.label}
                    onChange={(e) => setNewAddress((p) => ({ ...p, label: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>First Name *</Label>
                  <Input
                    placeholder="John"
                    value={newAddress.firstName}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, firstName: e.target.value })); setAddressErrors((p) => ({ ...p, firstName: '' })); }}
                  />
                  {addressErrors.firstName && <p className="text-xs text-red-500">{addressErrors.firstName}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Last Name *</Label>
                  <Input
                    placeholder="Doe"
                    value={newAddress.lastName}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, lastName: e.target.value })); setAddressErrors((p) => ({ ...p, lastName: '' })); }}
                  />
                  {addressErrors.lastName && <p className="text-xs text-red-500">{addressErrors.lastName}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input
                    placeholder="+33 6 12 34 56 78"
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Street Address *</Label>
                  <Input
                    placeholder="123 Rue de la Paix"
                    value={newAddress.street}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, street: e.target.value })); setAddressErrors((p) => ({ ...p, street: '' })); }}
                  />
                  {addressErrors.street && <p className="text-xs text-red-500">{addressErrors.street}</p>}
                </div>
                <div className="space-y-2">
                  <Label>City *</Label>
                  <Input
                    placeholder="Paris"
                    value={newAddress.city}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, city: e.target.value })); setAddressErrors((p) => ({ ...p, city: '' })); }}
                  />
                  {addressErrors.city && <p className="text-xs text-red-500">{addressErrors.city}</p>}
                </div>
                <div className="space-y-2">
                  <Label>State / Region</Label>
                  <Input
                    placeholder="Île-de-France"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress((p) => ({ ...p, state: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Zip Code *</Label>
                  <Input
                    placeholder="75001"
                    value={newAddress.zipCode}
                    onChange={(e) => { setNewAddress((p) => ({ ...p, zipCode: e.target.value })); setAddressErrors((p) => ({ ...p, zipCode: '' })); }}
                  />
                  {addressErrors.zipCode && <p className="text-xs text-red-500">{addressErrors.zipCode}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Country</Label>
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
                  Save as default address
                </Label>
              </div>
              <Button
                onClick={handleSaveAddress}
                disabled={savingAddress}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {savingAddress ? <Loader2 className="size-4 animate-spin mr-2" /> : <Plus className="size-4 mr-2" />}
                Save Address
              </Button>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Shipping Method */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Shipping Method</h3>
        {isLoadingShipping ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-6 animate-spin text-emerald-600" />
          </div>
        ) : shippingMethods.length > 0 ? (
          <RadioGroup value={selectedShippingMethodId} onValueChange={setSelectedShippingMethodId} className="space-y-3">
            {shippingMethods.map((method) => (
              <label
                key={method.id}
                htmlFor={`ship-${method.id}`}
                className={`flex items-center gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  selectedShippingMethodId === method.id
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-muted hover:border-emerald-200'
                }`}
              >
                <RadioGroupItem value={method.id} id={`ship-${method.id}`} />
                <Truck className="size-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="font-medium">{method.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {method.description && `${method.description} · `}
                    {method.estimatedDays} business days
                  </p>
                </div>
                <span className="font-semibold">
                  {method.price === 0 ? <span className="text-emerald-600">Free</span> : formatPrice(method.price)}
                </span>
              </label>
            ))}
          </RadioGroup>
        ) : (
          <p className="text-sm text-muted-foreground py-4">No shipping methods available.</p>
        )}
      </div>

      <div className="flex justify-end">
        <Button onClick={handleStep1Next} className="bg-emerald-600 hover:bg-emerald-700 text-white">
          Continue to Payment
          <ArrowRight className="size-4 ml-2" />
        </Button>
      </div>
    </div>
  );

  // ====== STEP 2: PAYMENT ======
  const StepPayment = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Payment Information</h3>
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="card-number">Card Number</Label>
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
              <Label htmlFor="card-expiry">Expiry Date</Label>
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
              <Label htmlFor="card-cvv">CVV</Label>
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
            <Label htmlFor="card-name">Cardholder Name</Label>
            <Input
              id="card-name"
              placeholder="John Doe"
              value={cardName}
              onChange={(e) => { setCardName(e.target.value); setPaymentErrors((p) => ({ ...p, cardName: '' })); }}
            />
            {paymentErrors.cardName && <p className="text-xs text-red-500">{paymentErrors.cardName}</p>}
          </div>
          <div className="flex items-center gap-2 pt-2">
            <Lock className="size-4 text-emerald-600" />
            <span className="text-xs text-muted-foreground">Your payment information is encrypted and secure</span>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setCurrentStep(1)}>
          <ArrowLeft className="size-4 mr-2" />
          Back to Shipping
        </Button>
        <Button onClick={handleStep2Next} className="bg-emerald-600 hover:bg-emerald-700 text-white">
          Review Order
          <ArrowRight className="size-4 ml-2" />
        </Button>
      </div>
    </div>
  );

  // ====== STEP 3: REVIEW ======
  const StepReview = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Review Your Order</h3>

      {/* Shipping Address */}
      {selectedAddress && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-sm text-muted-foreground mb-1">Shipping Address</p>
                <p className="font-medium">{selectedAddress.firstName} {selectedAddress.lastName}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedAddress.street}, {selectedAddress.city}{selectedAddress.state ? `, ${selectedAddress.state}` : ''} {selectedAddress.zipCode}
                </p>
                <p className="text-sm text-muted-foreground">{selectedAddress.country}</p>
              </div>
              <Button variant="ghost" size="sm" className="text-emerald-600" onClick={() => setCurrentStep(1)}>
                Edit
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Shipping Method */}
      {selectedShippingMethod && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-sm text-muted-foreground mb-1">Shipping Method</p>
                <p className="font-medium">{selectedShippingMethod.name}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedShippingMethod.estimatedDays} business days · {selectedShippingMethod.price === 0 ? 'Free' : formatPrice(selectedShippingMethod.price)}
                </p>
              </div>
              <Button variant="ghost" size="sm" className="text-emerald-600" onClick={() => setCurrentStep(1)}>
                Edit
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Method */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-sm text-muted-foreground mb-1">Payment Method</p>
              <p className="font-medium">Credit Card</p>
              <p className="text-sm text-muted-foreground">
                •••• •••• •••• {cardNumber.replace(/\s/g, '').slice(-4)}
              </p>
            </div>
            <Button variant="ghost" size="sm" className="text-emerald-600" onClick={() => setCurrentStep(2)}>
              Edit
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Order Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Order Items ({cartItems.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {cartItems.map((item) => {
            const images = parseImages(item.product.images);
            const unitPrice = item.variant?.price || item.product.price;
            return (
              <div key={item.id} className="flex gap-3">
                <div className="size-14 rounded-md overflow-hidden bg-muted flex-shrink-0">
                  {images[0] ? (
                    <img src={images[0]} alt={item.product.name} className="size-full object-cover" />
                  ) : (
                    <ShoppingBag className="size-6 text-muted-foreground/30 m-auto" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.product.name}</p>
                  {item.variant && <p className="text-xs text-muted-foreground">{item.variant.name}</p>}
                  <p className="text-xs text-muted-foreground">Qty: {item.quantity} × {formatPrice(unitPrice)}</p>
                </div>
                <p className="text-sm font-medium flex-shrink-0">{formatPrice(unitPrice * item.quantity)}</p>
              </div>
            );
          })}
          <Separator />
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatPrice(cartTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span>{shippingCost === 0 ? <span className="text-emerald-600">Free</span> : formatPrice(shippingCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax (20%)</span>
              <span>{formatPrice(taxAmount)}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-lg pt-1">
              <span>Total</span>
              <span>{formatPrice(totalAmount)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setCurrentStep(2)}>
          <ArrowLeft className="size-4 mr-2" />
          Back to Payment
        </Button>
        <Button
          onClick={handlePlaceOrder}
          disabled={placingOrder}
          className="bg-emerald-600 hover:bg-emerald-700 text-white h-12 px-8 text-base"
        >
          {placingOrder ? (
            <Loader2 className="size-4 animate-spin mr-2" />
          ) : (
            <Lock className="size-4 mr-2" />
          )}
          Place Order — {formatPrice(totalAmount)}
        </Button>
      </div>
    </div>
  );

  // ====== STEP 4: CONFIRMATION ======
  const StepConfirmation = () => (
    <div className="text-center py-12 max-w-lg mx-auto">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 mb-6 animate-bounce">
        <CheckCircle2 className="size-10 text-emerald-600" />
      </div>
      <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Order Placed Successfully!</h2>
      <p className="text-muted-foreground mb-8">Thank you for your purchase. We&apos;ll send you a confirmation email shortly.</p>

      <Card className="text-left mb-8">
        <CardContent className="p-6 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Order Number</span>
            <span className="font-mono font-semibold text-emerald-600">{orderNumber}</span>
          </div>
          <Separator />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Estimated Delivery</span>
            <span className="font-medium">{estimatedDelivery || '5-7 business days'}</span>
          </div>
          <Separator />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Payment Status</span>
            <Badge className="bg-emerald-100 text-emerald-700">Processing</Badge>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button
          onClick={() => navigate('orders')}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          <Package className="size-4 mr-2" />
          View Orders
        </Button>
        <Button variant="outline" onClick={() => navigate('home')}>
          Continue Shopping
        </Button>
      </div>
    </div>
  );

  // ====== MAIN RENDER ======
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Breadcrumb-like header */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <button onClick={() => navigate('cart')} className="hover:text-emerald-600 transition-colors">
          Cart
        </button>
        <ChevronRight className="size-3" />
        <span className="text-foreground font-medium">Checkout</span>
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
                <ShieldCheck className="size-3 text-emerald-600" />
                <span>Secure 256-bit SSL encryption</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
