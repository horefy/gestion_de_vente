'use client';

import { useState } from 'react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Store,
  ShoppingBag,
  ArrowRight,
  Loader2,
} from 'lucide-react';

export default function AuthPage() {
  const { pageParams, navigate, setAuth } = useStore();
  const initialTab = pageParams?.mode === 'register' ? 'register' : 'login';
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginRemember, setLoginRemember] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState<'CLIENT' | 'SELLER'>('CLIENT');
  const [regShopName, setRegShopName] = useState('');
  const [regShopDescription, setRegShopDescription] = useState('');
  const [regTerms, setRegTerms] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Validation errors
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  const validateLogin = () => {
    const errors: Record<string, string> = {};
    if (!loginEmail.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail)) errors.email = 'Invalid email format';
    if (!loginPassword) errors.password = 'Password is required';
    setLoginErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRegister = () => {
    const errors: Record<string, string> = {};
    if (!regName.trim()) errors.name = 'Name is required';
    if (!regEmail.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) errors.email = 'Invalid email format';
    if (!regPassword) errors.password = 'Password is required';
    else if (regPassword.length < 6) errors.password = 'Password must be at least 6 characters';
    if (regPassword !== regConfirmPassword) errors.confirmPassword = 'Passwords do not match';
    if (regRole === 'SELLER' && !regShopName.trim()) errors.shopName = 'Shop name is required';
    if (!regTerms) errors.terms = 'You must agree to the terms';
    setRegErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateLogin()) return;
    setLoginLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        // Set user directly from login response + store token
        setAuth(data.data.user, data.data.token);
        toast.success('Welcome back!', { description: 'You have been logged in successfully.' });
        // Navigate based on role
        const role = data.data.user.role;
        if (role === 'ADMIN') {
          navigate('admin-dashboard');
        } else if (role === 'SELLER') {
          navigate('seller-dashboard');
        } else {
          navigate('home');
        }
      } else {
        toast.error('Login failed', { description: data.error || 'Invalid credentials' });
      }
    } catch {
      toast.error('Login failed', { description: 'Something went wrong. Please try again.' });
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!validateRegister()) return;
    setRegLoading(true);
    try {
      // Create user account (with role)
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          role: regRole,
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        // Set user directly from register response + store token
        setAuth(data.data.user, data.data.token);

        // If seller, also register the shop
        if (regRole === 'SELLER' && regShopName) {
          try {
            const sellerRes = await fetch('/api/seller/register', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-auth-token': data.data.token,
              },
              credentials: 'include',
              body: JSON.stringify({ shopName: regShopName, shopDescription: regShopDescription }),
            });
            const sellerData = await sellerRes.json();
            if (!sellerData.success) {
              toast.warning('Shop registration pending', {
                description: 'Your account was created but shop registration needs attention. You can complete it later from your dashboard.',
              });
            }
          } catch {
            toast.warning('Shop registration pending', {
              description: 'Your account was created. You can complete shop setup from your dashboard.',
            });
          }
        }
        toast.success('Account created!', {
          description: 'Welcome to MarketZone!',
        });
        // Navigate based on role
        const role = data.data.user.role;
        if (role === 'SELLER') {
          navigate('seller-dashboard');
        } else {
          navigate('home');
        }
      } else {
        toast.error('Registration failed', { description: data.error || 'Could not create account' });
      }
    } catch (error) {
      console.error('Registration error:', error);
      toast.error('Registration failed', { description: 'Something went wrong. Please try again.' });
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-emerald-600 mb-4">
            <Store className="size-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Welcome to MarketZone</h1>
          <p className="text-muted-foreground mt-1">Your premium marketplace destination</p>
        </div>

        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-0 pt-6 px-6">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'login' | 'register')}>
              <TabsList className="w-full bg-muted/50">
                <TabsTrigger value="login" className="flex-1 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
                  Login
                </TabsTrigger>
                <TabsTrigger value="register" className="flex-1 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
                  Register
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>

          <CardContent className="p-6">
            {activeTab === 'login' ? (
              /* ====== LOGIN FORM ====== */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={loginEmail}
                      onChange={(e) => { setLoginEmail(e.target.value); setLoginErrors((p) => ({ ...p, email: '' })); }}
                      className="pl-10"
                    />
                  </div>
                  {loginErrors.email && <p className="text-xs text-red-500">{loginErrors.email}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => { setLoginPassword(e.target.value); setLoginErrors((p) => ({ ...p, password: '' })); }}
                      className="pl-10 pr-10"
                      onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showLoginPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {loginErrors.password && <p className="text-xs text-red-500">{loginErrors.password}</p>}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="remember"
                      checked={loginRemember}
                      onCheckedChange={(v) => setLoginRemember(v as boolean)}
                    />
                    <Label htmlFor="remember" className="text-sm font-normal cursor-pointer">Remember me</Label>
                  </div>
                  <button
                    type="button"
                    className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
                    onClick={() => toast.info('Password reset coming soon')}
                  >
                    Forgot password?
                  </button>
                </div>

                <Button
                  onClick={handleLogin}
                  disabled={loginLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-11"
                >
                  {loginLoading ? (
                    <Loader2 className="size-4 animate-spin mr-2" />
                  ) : (
                    <ArrowRight className="size-4 mr-2" />
                  )}
                  Sign In
                </Button>

                <div className="relative my-6">
                  <Separator />
                  <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-xs text-muted-foreground uppercase">
                    Or continue with
                  </span>
                </div>

                <Button
                  variant="outline"
                  className="w-full h-11"
                  onClick={() => toast.info('Coming soon', { description: 'Google OAuth will be available soon!' })}
                >
                  <svg className="size-5 mr-2" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Continue with Google
                </Button>

                <p className="text-center text-sm text-muted-foreground mt-4">
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('register')}
                    className="text-emerald-600 hover:text-emerald-700 font-medium"
                  >
                    Register
                  </button>
                </p>
              </div>
            ) : (
              /* ====== REGISTER FORM ====== */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-name">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="reg-name"
                      placeholder="John Doe"
                      value={regName}
                      onChange={(e) => { setRegName(e.target.value); setRegErrors((p) => ({ ...p, name: '' })); }}
                      className="pl-10"
                    />
                  </div>
                  {regErrors.name && <p className="text-xs text-red-500">{regErrors.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="you@example.com"
                      value={regEmail}
                      onChange={(e) => { setRegEmail(e.target.value); setRegErrors((p) => ({ ...p, email: '' })); }}
                      className="pl-10"
                    />
                  </div>
                  {regErrors.email && <p className="text-xs text-red-500">{regErrors.email}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="reg-password"
                      type={showRegPassword ? 'text' : 'password'}
                      placeholder="At least 6 characters"
                      value={regPassword}
                      onChange={(e) => { setRegPassword(e.target.value); setRegErrors((p) => ({ ...p, password: '' })); }}
                      className="pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showRegPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {regErrors.password && <p className="text-xs text-red-500">{regErrors.password}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-confirm-password">Confirm Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="reg-confirm-password"
                      type={showRegConfirmPassword ? 'text' : 'password'}
                      placeholder="Repeat your password"
                      value={regConfirmPassword}
                      onChange={(e) => { setRegConfirmPassword(e.target.value); setRegErrors((p) => ({ ...p, confirmPassword: '' })); }}
                      className="pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showRegConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {regErrors.confirmPassword && <p className="text-xs text-red-500">{regErrors.confirmPassword}</p>}
                </div>

                {/* Role Selector */}
                <div className="space-y-2">
                  <Label>I want to</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => { setRegRole('CLIENT'); setRegErrors((p) => ({ ...p, shopName: '' })); }}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        regRole === 'CLIENT'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-muted bg-card text-muted-foreground hover:border-emerald-300'
                      }`}
                    >
                      <ShoppingBag className="size-6" />
                      <span className="text-sm font-medium">Shop</span>
                      <span className="text-xs">Buy products</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegRole('SELLER')}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        regRole === 'SELLER'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-muted bg-card text-muted-foreground hover:border-emerald-300'
                      }`}
                    >
                      <Store className="size-6" />
                      <span className="text-sm font-medium">Sell</span>
                      <span className="text-xs">Open a shop</span>
                    </button>
                  </div>
                </div>

                {/* Seller-specific fields */}
                {regRole === 'SELLER' && (
                  <div className="space-y-4 p-4 bg-emerald-50/50 rounded-lg border border-emerald-100">
                    <p className="text-sm font-medium text-emerald-700">Shop Information</p>
                    <div className="space-y-2">
                      <Label htmlFor="shop-name">Shop Name</Label>
                      <Input
                        id="shop-name"
                        placeholder="My Awesome Shop"
                        value={regShopName}
                        onChange={(e) => { setRegShopName(e.target.value); setRegErrors((p) => ({ ...p, shopName: '' })); }}
                      />
                      {regErrors.shopName && <p className="text-xs text-red-500">{regErrors.shopName}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="shop-desc">Shop Description</Label>
                      <Textarea
                        id="shop-desc"
                        placeholder="Tell us about your shop..."
                        value={regShopDescription}
                        onChange={(e) => setRegShopDescription(e.target.value)}
                        rows={3}
                      />
                    </div>
                  </div>
                )}

                {/* Terms */}
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="terms"
                    checked={regTerms}
                    onCheckedChange={(v) => { setRegTerms(v as boolean); setRegErrors((p) => ({ ...p, terms: '' })); }}
                    className="mt-0.5"
                  />
                  <Label htmlFor="terms" className="text-sm font-normal leading-snug cursor-pointer">
                    I agree to the{' '}
                    <span className="text-emerald-600 hover:text-emerald-700 cursor-pointer">Terms of Service</span>
                    {' '}and{' '}
                    <span className="text-emerald-600 hover:text-emerald-700 cursor-pointer">Privacy Policy</span>
                  </Label>
                </div>
                {regErrors.terms && <p className="text-xs text-red-500">{regErrors.terms}</p>}

                <Button
                  onClick={handleRegister}
                  disabled={regLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-11"
                >
                  {regLoading ? (
                    <Loader2 className="size-4 animate-spin mr-2" />
                  ) : (
                    <ArrowRight className="size-4 mr-2" />
                  )}
                  Create Account
                </Button>

                <p className="text-center text-sm text-muted-foreground mt-4">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className="text-emerald-600 hover:text-emerald-700 font-medium"
                  >
                    Sign In
                  </button>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
