'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  Globe,
  Zap,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

// Google Identity Services types
interface CredentialResponse {
  credential: string;
  clientId?: string;
  select_by?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: CredentialResponse) => void;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              logo_alignment?: 'left' | 'center';
            }
          ) => void;
          prompt: (callback?: (notification: { isNotDisplayed: () => boolean; isSkippedMoment: () => boolean }) => void) => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

export default function AuthPage() {
  const { pageParams, navigate, setAuth, language, setLanguage } = useStore();
  const lang = language;
  const initialTab = pageParams?.mode === 'register' ? 'register' : 'login';
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);

  // ---- Password Strength Helpers ----
  const getPasswordStrength = (pw: string): number => {
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };
  const getPasswordStrengthColor = (pw: string): string => {
    const s = getPasswordStrength(pw);
    if (s <= 1) return 'bg-red-500';
    if (s === 2) return 'bg-amber-500';
    if (s === 3) return 'bg-blue-400';
    return 'bg-blue-600';
  };
  const getPasswordStrengthTextColor = (pw: string): string => {
    const s = getPasswordStrength(pw);
    if (s <= 1) return 'text-red-500';
    if (s === 2) return 'text-amber-600';
    if (s === 3) return 'text-blue-500';
    return 'text-blue-600';
  };
  const getPasswordStrengthLabel = (pw: string, lng: string): string => {
    const s = getPasswordStrength(pw);
    if (s <= 1) return t('auth.passwordWeak', lng);
    if (s === 2) return t('auth.passwordFair', lng);
    if (s === 3) return t('auth.passwordGood', lng);
    return t('auth.passwordStrong', lng);
  };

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

  // Google Sign-In state
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [googleConfigured, setGoogleConfigured] = useState(true); // assume true until we know
  const [googleConfigChecked, setGoogleConfigChecked] = useState(false);
  const googleScriptLoaded = useRef(false);
  const googleCallbackRef = useRef<((response: CredentialResponse) => void) | null>(null);
  const googleButtonRef = useRef<HTMLDivElement | null>(null);

  // Quick Login Dialog state
  const [showSignInDialog, setShowSignInDialog] = useState(false);
  const [quickLoginEmail, setQuickLoginEmail] = useState('');
  const [quickLoginName, setQuickLoginName] = useState('');
  const [quickLoginLoading, setQuickLoginLoading] = useState(false);
  const [quickLoginErrors, setQuickLoginErrors] = useState<Record<string, string>>({});

  // Forgot Password Dialog state
  const [showForgotPasswordDialog, setShowForgotPasswordDialog] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotErrors, setForgotErrors] = useState<Record<string, string>>({});

  // Reset Password Dialog state
  const [showResetPasswordDialog, setShowResetPasswordDialog] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetErrors, setResetErrors] = useState<Record<string, string>>({});
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false);

  const validateLogin = () => {
    const errors: Record<string, string> = {};
    if (!loginEmail.trim()) errors.email = t('auth.emailRequired', lang);
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail)) errors.email = t('auth.emailInvalid', lang);
    if (!loginPassword) errors.password = t('auth.passwordRequired', lang);
    setLoginErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRegister = () => {
    const errors: Record<string, string> = {};
    if (!regName.trim()) errors.name = t('auth.nameRequired', lang);
    if (!regEmail.trim()) errors.email = t('auth.emailRequired', lang);
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) errors.email = t('auth.emailInvalid', lang);
    if (!regPassword) errors.password = t('auth.passwordRequired', lang);
    else if (regPassword.length < 6) errors.password = t('auth.passwordMin', lang);
    if (regPassword !== regConfirmPassword) errors.confirmPassword = t('auth.passwordMismatch', lang);
    if (regRole === 'SELLER' && !regShopName.trim()) errors.shopName = t('auth.shopNameRequired', lang);
    if (!regTerms) errors.terms = t('auth.termsRequired', lang);
    setRegErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateQuickLogin = () => {
    const errors: Record<string, string> = {};
    if (!quickLoginEmail.trim()) errors.email = t('auth.emailRequired', lang);
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(quickLoginEmail)) errors.email = t('auth.emailInvalid', lang);
    setQuickLoginErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ---- Google Sign-In ----
  const handleGoogleCallback = useCallback(async (response: CredentialResponse) => {
    setGoogleLoading(true);
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ idToken: response.credential }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAuth(data.data.user, data.data.token);
        toast.success(t('auth.welcomeBack', lang), { description: t('auth.loggedIn', lang) });
        const role = data.data.user.role;
        if (role !== 'SELLER' && role !== 'ADMIN') {
          const { loadCart } = useStore.getState();
          await loadCart();
        }
        if (role === 'ADMIN') {
          navigate('admin-dashboard');
        } else if (role === 'SELLER') {
          navigate('seller-dashboard');
        } else {
          navigate('home');
        }
        setShowSignInDialog(false);
      } else {
        toast.error(t('auth.googleSignInFailed', lang), {
          description: data.error || t('auth.googleSignInFailedDesc', lang),
        });
      }
    } catch {
      toast.error(t('auth.googleSignInFailed', lang), {
        description: t('auth.networkError', lang),
      });
    } finally {
      setGoogleLoading(false);
    }
  }, [lang, navigate, setAuth]);

  // Keep the callback ref updated so Google's callback always uses the latest
  useEffect(() => {
    googleCallbackRef.current = handleGoogleCallback;
  }, [handleGoogleCallback]);

  // Load Google Identity Services script
  useEffect(() => {
    if (googleScriptLoaded.current) return;

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      googleScriptLoaded.current = true;
    };
    document.head.appendChild(script);

    return () => {
      // Don't remove the script on unmount to avoid reloading issues
    };
  }, []);

  // Fetch Google Client ID from config API
  useEffect(() => {
    fetch('/api/auth/google/config')
      .then((res) => res.json())
      .then((data) => {
        if (data.clientId) {
          setGoogleClientId(data.clientId);
          setGoogleConfigured(true);
        } else {
          setGoogleConfigured(false);
        }
        setGoogleConfigChecked(true);
      })
      .catch(() => {
        setGoogleConfigured(false);
        setGoogleConfigChecked(true);
      });
  }, []);

  // Render Google Sign-In button when dialog is open and Google is configured
  useEffect(() => {
    if (!showSignInDialog || !googleConfigured || !googleClientId || !googleScriptLoaded.current) return;

    const timer = setTimeout(() => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return;

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response: CredentialResponse) => {
          if (googleCallbackRef.current) {
            googleCallbackRef.current(response);
          }
        },
        cancel_on_tap_outside: true,
      });

      // Clear any previous content
      googleButtonRef.current.innerHTML = '';

      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        width: googleButtonRef.current.offsetWidth,
        text: 'continue_with',
        shape: 'rectangular',
      });
    }, 200);

    return () => clearTimeout(timer);
  }, [showSignInDialog, googleConfigured, googleClientId]);

  const handleGoogleSignInPrompt = async () => {
    if (!googleConfigured || !googleClientId) {
      toast.info(t('auth.googleNotConfigured', lang), {
        description: t('auth.googleNotConfiguredDesc', lang),
      });
      return;
    }

    if (!window.google?.accounts?.id) {
      toast.error(t('auth.googleNotAvailable', lang));
      return;
    }

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: (response: CredentialResponse) => {
        if (googleCallbackRef.current) {
          googleCallbackRef.current(response);
        }
      },
      cancel_on_tap_outside: true,
    });

    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed()) {
        toast.info(t('auth.continueWithGoogle', lang));
      }
    });
  };

  // ---- Quick Login (Passwordless) ----
  const handleQuickLogin = async () => {
    if (!validateQuickLogin()) return;
    setQuickLoginLoading(true);
    try {
      const res = await fetch('/api/auth/quick-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: quickLoginEmail, name: quickLoginName || undefined }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAuth(data.data.user, data.data.token);
        const isNewUser = data.data.isNewUser;
        toast.success(isNewUser ? t('auth.quickLoginNewUser', lang) : t('auth.quickLoginSuccess', lang), {
          description: isNewUser ? t('auth.welcomeMarket', lang) : t('auth.loggedIn', lang),
        });
        const role = data.data.user.role;
        if (role !== 'SELLER' && role !== 'ADMIN') {
          const { loadCart } = useStore.getState();
          await loadCart();
        }
        if (role === 'ADMIN') {
          navigate('admin-dashboard');
        } else if (role === 'SELLER') {
          navigate('seller-dashboard');
        } else {
          navigate('home');
        }
        setShowSignInDialog(false);
      } else {
        toast.error(t('auth.quickLoginFailed', lang), {
          description: data.error || t('auth.networkError', lang),
        });
      }
    } catch {
      toast.error(t('auth.quickLoginFailed', lang), {
        description: t('auth.networkError', lang),
      });
    } finally {
      setQuickLoginLoading(false);
    }
  };

  const openSignInDialog = () => {
    setQuickLoginEmail('');
    setQuickLoginName('');
    setQuickLoginErrors({});
    setShowSignInDialog(true);
  };

  // ---- End Google/Quick Sign-In ----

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
        setAuth(data.data.user, data.data.token);
        toast.success(t('auth.welcomeBack', lang), { description: t('auth.loggedIn', lang) });
        const role = data.data.user.role;
        if (role !== 'SELLER' && role !== 'ADMIN') {
          const { loadCart } = useStore.getState();
          await loadCart();
        }
        if (role === 'ADMIN') {
          navigate('admin-dashboard');
        } else if (role === 'SELLER') {
          navigate('seller-dashboard');
        } else {
          navigate('home');
        }
      } else {
        toast.error(t('auth.loginFailed', lang), { description: data.error || t('auth.invalidCredentials', lang) });
      }
    } catch {
      toast.error(t('auth.loginFailed', lang), { description: t('auth.networkError', lang) });
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!validateRegister()) return;
    setRegLoading(true);
    try {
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
        setAuth(data.data.user, data.data.token);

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
            if (sellerData.success) {
              try {
                const meRes = await fetch('/api/auth/me', {
                  headers: { 'x-auth-token': data.data.token },
                  credentials: 'include',
                });
                const meData = await meRes.json();
                if (meData.success && meData.data) {
                  setAuth(meData.data, data.data.token);
                }
              } catch {
                // Non-critical - user is already registered
              }
            } else {
              toast.warning(t('auth.shopRegPending', lang));
            }
          } catch {
            toast.warning(t('auth.shopRegPending', lang));
          }
        }
        toast.success(t('auth.accountCreated', lang), {
          description: t('auth.welcomeMarket', lang),
        });
        if (data.data.user.role === 'CLIENT') {
          const { loadCart } = useStore.getState();
          await loadCart();
        }
        const role = data.data.user.role;
        if (role === 'SELLER') {
          navigate('seller-dashboard');
        } else {
          navigate('home');
        }
      } else {
        toast.error(t('auth.registerFailed', lang), { description: data.error || t('auth.registerFailed', lang) });
      }
    } catch (error) {
      console.error('Registration error:', error);
      toast.error(t('auth.registerFailed', lang), { description: error instanceof TypeError ? t('auth.networkError', lang) : t('auth.serverError', lang) });
    } finally {
      setRegLoading(false);
    }
  };

  // ---- Forgot Password ----
  const handleForgotPassword = async () => {
    const errors: Record<string, string> = {};
    if (!forgotEmail.trim()) errors.email = t('auth.emailRequired', lang);
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) errors.email = t('auth.emailInvalid', lang);
    setForgotErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setForgotLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        // Show reset password dialog with token
        setResetToken(data.data.token);
        setResetEmail(forgotEmail.trim());
        setShowForgotPasswordDialog(false);
        setShowResetPasswordDialog(true);
        toast.success(lang === 'fr' ? 'Code de réinitialisation généré' : 'Reset code generated', {
          description: lang === 'fr' ? 'Utilisez le code pour réinitialiser votre mot de passe' : 'Use the code to reset your password',
        });
      } else {
        toast.info(lang === 'fr' ? 'Si un compte existe avec cet email, un code sera généré' : 'If an account exists with this email, a code will be generated');
        setShowForgotPasswordDialog(false);
      }
    } catch {
      toast.error(lang === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      setForgotLoading(false);
    }
  };

  // ---- Reset Password ----
  const handleResetPassword = async () => {
    const errors: Record<string, string> = {};
    if (!resetToken.trim()) errors.token = lang === 'fr' ? 'Code requis' : 'Code is required';
    if (!resetEmail.trim()) errors.email = t('auth.emailRequired', lang);
    if (!resetNewPassword) errors.newPassword = t('auth.passwordRequired', lang);
    else if (resetNewPassword.length < 6) errors.newPassword = t('auth.passwordMin', lang);
    if (resetNewPassword !== resetConfirmPassword) errors.confirmPassword = t('auth.passwordMismatch', lang);
    setResetErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setResetLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: resetToken.trim(),
          email: resetEmail.trim(),
          newPassword: resetNewPassword,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(lang === 'fr' ? 'Mot de passe réinitialisé avec succès' : 'Password reset successfully', {
          description: lang === 'fr' ? 'Vous pouvez maintenant vous connecter' : 'You can now sign in with your new password',
        });
        // Pre-fill login email
        setLoginEmail(resetEmail.trim());
        setLoginPassword('');
        setShowResetPasswordDialog(false);
        setResetToken('');
        setResetEmail('');
        setResetNewPassword('');
        setResetConfirmPassword('');
      } else {
        toast.error(lang === 'fr' ? 'Échec de la réinitialisation' : 'Reset failed', {
          description: data.error || (lang === 'fr' ? 'Veuillez réessayer' : 'Please try again'),
        });
      }
    } catch {
      toast.error(lang === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo + Language Toggle */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-blue-600 mb-4">
            <Store className="size-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">{t('auth.welcome', lang)}</h1>
          <p className="text-muted-foreground mt-1">{t('auth.subtitle', lang)}</p>
          {/* Language toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLanguage(lang === 'fr' ? 'en' : 'fr')}
            className="mt-3 gap-1.5 text-muted-foreground hover:text-blue-600"
          >
            <Globe className="size-4" />
            {lang === 'fr' ? 'Français / English' : 'English / Français'}
          </Button>
        </div>

        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-0 pt-6 px-6">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'login' | 'register')}>
              <TabsList className="w-full bg-muted/50">
                <TabsTrigger value="login" className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                  {t('auth.login', lang)}
                </TabsTrigger>
                <TabsTrigger value="register" className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                  {t('auth.register', lang)}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>

          <CardContent className="p-6">
            {activeTab === 'login' ? (
              /* ====== LOGIN FORM ====== */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">{t('auth.email', lang)}</Label>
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
                  <Label htmlFor="login-password">{t('auth.password', lang)}</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => { setLoginPassword(e.target.value); setLoginErrors((p) => ({ ...p, password: '' })); }}
                      className="pl-10 pr-10"
                      onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 min-w-[44px] min-h-[44px] flex items-center justify-center -translate-y-1/2"
                      aria-label={showLoginPassword ? t('auth.hidePassword', lang) : t('auth.showPassword', lang)}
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
                    <Label htmlFor="remember" className="text-sm font-normal cursor-pointer">{t('auth.rememberMe', lang)}</Label>
                  </div>
                  <button
                    type="button"
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    onClick={() => {
                      setForgotEmail(loginEmail);
                      setForgotErrors({});
                      setShowForgotPasswordDialog(true);
                    }}
                  >
                    {t('auth.forgotPassword', lang)}
                  </button>
                </div>

                <Button
                  onClick={handleLogin}
                  disabled={loginLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
                >
                  {loginLoading ? (
                    <Loader2 className="size-4 animate-spin mr-2" />
                  ) : (
                    <ArrowRight className="size-4 mr-2" />
                  )}
                  {t('auth.signIn', lang)}
                </Button>

                <div className="relative my-6">
                  <Separator />
                  <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-xs text-muted-foreground uppercase">
                    {t('auth.orContinueWith', lang)}
                  </span>
                </div>

                <Button
                  variant="outline"
                  className="w-full h-11"
                  onClick={openSignInDialog}
                  disabled={googleLoading || !googleConfigChecked}
                >
                  {googleLoading || !googleConfigChecked ? (
                    <Loader2 className="size-5 mr-2 animate-spin" />
                  ) : (
                    <svg className="size-5 mr-2" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                  )}
                  {!googleConfigChecked ? (lang === 'fr' ? 'Chargement...' : 'Loading...') : t('auth.continueWithGoogle', lang)}
                </Button>

                <p className="text-center text-sm text-muted-foreground mt-4">
                  {t('auth.noAccount', lang)}{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('register')}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    {t('auth.register', lang)}
                  </button>
                </p>
              </div>
            ) : (
              /* ====== REGISTER FORM ====== */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-name">{t('auth.fullName', lang)}</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="reg-name"
                      placeholder={lang === 'fr' ? 'Jean Dupont' : 'John Doe'}
                      value={regName}
                      onChange={(e) => { setRegName(e.target.value); setRegErrors((p) => ({ ...p, name: '' })); }}
                      className="pl-10"
                    />
                  </div>
                  {regErrors.name && <p className="text-xs text-red-500">{regErrors.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-email">{t('auth.email', lang)}</Label>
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
                  <Label htmlFor="reg-password">{t('auth.password', lang)}</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="reg-password"
                      type={showRegPassword ? 'text' : 'password'}
                      placeholder={lang === 'fr' ? 'Au moins 6 caractères' : 'At least 6 characters'}
                      value={regPassword}
                      onChange={(e) => { setRegPassword(e.target.value); setRegErrors((p) => ({ ...p, password: '' })); }}
                      className="pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 min-w-[44px] min-h-[44px] flex items-center justify-center"
                      aria-label={showRegPassword ? t('auth.hidePassword', lang) : t('auth.showPassword', lang)}
                    >
                      {showRegPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {regErrors.password && <p className="text-xs text-red-500">{regErrors.password}</p>}
                  {/* Password Strength Indicator */}
                  {regPassword.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map((level) => (
                          <div
                            key={level}
                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                              getPasswordStrength(regPassword) >= level
                                ? getPasswordStrengthColor(regPassword)
                                : 'bg-muted'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-xs ${getPasswordStrengthTextColor(regPassword)}`}>
                        {t('auth.passwordStrength', lang)}: {getPasswordStrengthLabel(regPassword, lang)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-confirm-password">{t('auth.confirmPassword', lang)}</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="reg-confirm-password"
                      type={showRegConfirmPassword ? 'text' : 'password'}
                      placeholder={lang === 'fr' ? 'Répétez votre mot de passe' : 'Repeat your password'}
                      value={regConfirmPassword}
                      onChange={(e) => { setRegConfirmPassword(e.target.value); setRegErrors((p) => ({ ...p, confirmPassword: '' })); }}
                      className="pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 min-w-[44px] min-h-[44px] flex items-center justify-center"
                      aria-label={showRegConfirmPassword ? t('auth.hidePassword', lang) : t('auth.showPassword', lang)}
                    >
                      {showRegConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {regErrors.confirmPassword && <p className="text-xs text-red-500">{regErrors.confirmPassword}</p>}
                </div>

                {/* Role Selector */}
                <div className="space-y-2">
                  <Label>{t('auth.iWantTo', lang)}</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => { setRegRole('CLIENT'); setRegErrors((p) => ({ ...p, shopName: '' })); }}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        regRole === 'CLIENT'
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-muted bg-card text-muted-foreground hover:border-blue-300'
                      }`}
                    >
                      <ShoppingBag className="size-6" />
                      <span className="text-sm font-medium">{t('auth.shop', lang)}</span>
                      <span className="text-xs">{t('auth.shopDesc', lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegRole('SELLER')}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        regRole === 'SELLER'
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-muted bg-card text-muted-foreground hover:border-blue-300'
                      }`}
                    >
                      <Store className="size-6" />
                      <span className="text-sm font-medium">{t('auth.sell', lang)}</span>
                      <span className="text-xs">{t('auth.sellDesc', lang)}</span>
                    </button>
                  </div>
                </div>

                {/* Seller-specific fields */}
                {regRole === 'SELLER' && (
                  <div className="space-y-4 p-4 bg-blue-50/50 rounded-lg border border-blue-100">
                    <p className="text-sm font-medium text-blue-700">{t('auth.shopInfo', lang)}</p>
                    <div className="space-y-2">
                      <Label htmlFor="shop-name">{t('auth.shopName', lang)}</Label>
                      <Input
                        id="shop-name"
                        placeholder={lang === 'fr' ? 'Ma super boutique' : 'My Awesome Shop'}
                        value={regShopName}
                        onChange={(e) => { setRegShopName(e.target.value); setRegErrors((p) => ({ ...p, shopName: '' })); }}
                      />
                      {regErrors.shopName && <p className="text-xs text-red-500">{regErrors.shopName}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="shop-desc">{t('auth.shopDescription', lang)}</Label>
                      <Textarea
                        id="shop-desc"
                        placeholder={lang === 'fr' ? 'Parlez-nous de votre boutique...' : 'Tell us about your shop...'}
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
                    {t('auth.termsAgree', lang)}{' '}
                    <span className="text-blue-600 hover:text-blue-700 cursor-pointer">{t('auth.termsOfService', lang)}</span>
                    {' '}{t('auth.and', lang)}{' '}
                    <span className="text-blue-600 hover:text-blue-700 cursor-pointer">{t('auth.privacyPolicy', lang)}</span>
                  </Label>
                </div>
                {regErrors.terms && <p className="text-xs text-red-500">{regErrors.terms}</p>}

                <Button
                  onClick={handleRegister}
                  disabled={regLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
                >
                  {regLoading ? (
                    <Loader2 className="size-4 animate-spin mr-2" />
                  ) : (
                    <ArrowRight className="size-4 mr-2" />
                  )}
                  {t('auth.createAccount', lang)}
                </Button>

                <p className="text-center text-sm text-muted-foreground mt-4">
                  {t('auth.hasAccount', lang)}{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    {t('auth.signIn', lang)}
                  </button>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ====== SIGN-IN OPTIONS DIALOG ====== */}
      <Dialog open={showSignInDialog} onOpenChange={setShowSignInDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-blue-600" />
              {t('auth.signInOptions', lang)}
            </DialogTitle>
            <DialogDescription>
              {t('auth.chooseMethod', lang)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            {/* Google Sign-In Section */}
            {googleConfigured && googleClientId ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <svg className="size-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  {t('auth.googleSignInTitle', lang)}
                </div>
                <p className="text-xs text-muted-foreground">{t('auth.googleSignInDesc', lang)}</p>
                {/* Google rendered button container */}
                <div ref={googleButtonRef} className="w-full flex justify-center" />
                {googleLoading && (
                  <div className="flex items-center justify-center py-2">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-amber-800">
                  <AlertCircle className="size-4" />
                  {t('auth.googleSetupNeeded', lang)}
                </div>
                <p className="text-xs text-amber-700">{t('auth.googleSetupNeededDesc', lang)}</p>
              </div>
            )}

            {/* Divider */}
            <div className="relative">
              <Separator />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-3 text-xs text-muted-foreground uppercase">
                {lang === 'fr' ? 'ou' : 'or'}
              </span>
            </div>

            {/* Quick Login (Passwordless) Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Zap className="size-4 text-blue-600" />
                {t('auth.quickLoginTitle', lang)}
              </div>
              <p className="text-xs text-muted-foreground">{t('auth.quickLoginDesc', lang)}</p>

              {/* No password badge */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-blue-50 border border-blue-100">
                <Sparkles className="size-3.5 text-blue-600" />
                <span className="text-xs font-medium text-blue-700">{t('auth.quickLoginNoPassword', lang)}</span>
                <span className="text-xs text-blue-600">— {t('auth.quickLoginNoPasswordDesc', lang)}</span>
              </div>

              {/* Quick Login Form */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="quick-email" className="text-sm">{t('auth.quickLoginEmail', lang)}</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="quick-email"
                      type="email"
                      placeholder="you@example.com"
                      value={quickLoginEmail}
                      onChange={(e) => { setQuickLoginEmail(e.target.value); setQuickLoginErrors((p) => ({ ...p, email: '' })); }}
                      className="pl-10 h-10"
                      onKeyDown={(e) => e.key === 'Enter' && handleQuickLogin()}
                    />
                  </div>
                  {quickLoginErrors.email && <p className="text-xs text-red-500">{quickLoginErrors.email}</p>}
                  <p className="text-xs text-muted-foreground">{t('auth.quickLoginEmailHint', lang)}</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="quick-name" className="text-sm">{t('auth.quickLoginName', lang)}</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="quick-name"
                      type="text"
                      placeholder={t('auth.quickLoginNamePlaceholder', lang)}
                      value={quickLoginName}
                      onChange={(e) => setQuickLoginName(e.target.value)}
                      className="pl-10 h-10"
                      onKeyDown={(e) => e.key === 'Enter' && handleQuickLogin()}
                    />
                  </div>
                </div>

                <Button
                  onClick={handleQuickLogin}
                  disabled={quickLoginLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white h-10"
                >
                  {quickLoginLoading ? (
                    <Loader2 className="size-4 animate-spin mr-2" />
                  ) : (
                    <Zap className="size-4 mr-2" />
                  )}
                  {t('auth.quickLoginSubmit', lang)}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Forgot Password Dialog */}
      <Dialog open={showForgotPasswordDialog} onOpenChange={setShowForgotPasswordDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="size-5 text-blue-600" />
              {lang === 'fr' ? 'Mot de passe oublié' : 'Forgot Password'}
            </DialogTitle>
            <DialogDescription>
              {lang === 'fr'
                ? 'Entrez votre adresse e-mail pour recevoir un code de réinitialisation.'
                : 'Enter your email address to receive a reset code.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t('auth.email', lang)}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={forgotEmail}
                  onChange={(e) => { setForgotEmail(e.target.value); setForgotErrors(p => ({ ...p, email: '' })); }}
                  className="pl-10"
                  onKeyDown={(e) => e.key === 'Enter' && handleForgotPassword()}
                />
              </div>
              {forgotErrors.email && <p className="text-xs text-red-500">{forgotErrors.email}</p>}
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowForgotPasswordDialog(false)}>
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </Button>
            <Button
              onClick={handleForgotPassword}
              disabled={forgotLoading}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {forgotLoading ? (
                <Loader2 className="size-4 animate-spin mr-2" />
              ) : (
                <Mail className="size-4 mr-2" />
              )}
              {lang === 'fr' ? 'Envoyer le code' : 'Send Code'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={showResetPasswordDialog} onOpenChange={(open) => {
        if (!open) {
          setResetNewPassword('');
          setResetConfirmPassword('');
          setResetErrors({});
        }
        setShowResetPasswordDialog(open);
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="size-5 text-blue-600" />
              {lang === 'fr' ? 'Réinitialiser le mot de passe' : 'Reset Password'}
            </DialogTitle>
            <DialogDescription>
              {lang === 'fr'
                ? 'Entrez le code de réinitialisation et votre nouveau mot de passe.'
                : 'Enter the reset code and your new password.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Email (pre-filled, read-only) */}
            <div className="space-y-2">
              <Label>{t('auth.email', lang)}</Label>
              <Input
                type="email"
                value={resetEmail}
                readOnly
                className="bg-muted"
              />
            </div>

            {/* Reset Token */}
            <div className="space-y-2">
              <Label>{lang === 'fr' ? 'Code de réinitialisation' : 'Reset Code'}</Label>
              <Input
                value={resetToken}
                onChange={(e) => { setResetToken(e.target.value); setResetErrors(p => ({ ...p, token: '' })); }}
                placeholder={lang === 'fr' ? 'Collez le code ici...' : 'Paste the code here...'}
                className="font-mono text-sm"
              />
              {resetErrors.token && <p className="text-xs text-red-500">{resetErrors.token}</p>}
            </div>

            {/* New Password */}
            <div className="space-y-2">
              <Label>{lang === 'fr' ? 'Nouveau mot de passe' : 'New Password'}</Label>
              <div className="relative">
                <Input
                  type={showResetPassword ? 'text' : 'password'}
                  value={resetNewPassword}
                  onChange={(e) => { setResetNewPassword(e.target.value); setResetErrors(p => ({ ...p, newPassword: '' })); }}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword(!showResetPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                >
                  {showResetPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {resetNewPassword && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1,2,3,4].map(i => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full ${
                          getPasswordStrength(resetNewPassword) >= i
                            ? getPasswordStrengthColor(resetNewPassword)
                            : 'bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-xs ${getPasswordStrengthTextColor(resetNewPassword)}`}>
                    {getPasswordStrengthLabel(resetNewPassword, lang)}
                  </p>
                </div>
              )}
              {resetErrors.newPassword && <p className="text-xs text-red-500">{resetErrors.newPassword}</p>}
            </div>

            {/* Confirm New Password */}
            <div className="space-y-2">
              <Label>{lang === 'fr' ? 'Confirmer le nouveau mot de passe' : 'Confirm New Password'}</Label>
              <div className="relative">
                <Input
                  type={showResetConfirmPassword ? 'text' : 'password'}
                  value={resetConfirmPassword}
                  onChange={(e) => { setResetConfirmPassword(e.target.value); setResetErrors(p => ({ ...p, confirmPassword: '' })); }}
                  placeholder="••••••••"
                  className="pr-10"
                  onKeyDown={(e) => e.key === 'Enter' && handleResetPassword()}
                />
                <button
                  type="button"
                  onClick={() => setShowResetConfirmPassword(!showResetConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                >
                  {showResetConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {resetErrors.confirmPassword && <p className="text-xs text-red-500">{resetErrors.confirmPassword}</p>}
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowResetPasswordDialog(false)}>
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </Button>
            <Button
              onClick={handleResetPassword}
              disabled={resetLoading}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {resetLoading ? (
                <Loader2 className="size-4 animate-spin mr-2" />
              ) : (
                <Lock className="size-4 mr-2" />
              )}
              {lang === 'fr' ? 'Réinitialiser' : 'Reset Password'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
