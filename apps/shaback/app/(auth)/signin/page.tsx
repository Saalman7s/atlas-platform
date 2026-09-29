'use client';

import Image from 'next/image';
import { translateErrorMessage } from '@/lib/utils/error-translator';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/store/authStore';
import { zodResolver } from '@hookform/resolvers/zod';
import { RiErrorWarningFill } from '@remixicon/react';
import { AlertCircle, LoaderCircleIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Suspense } from 'react';

type AuthStep = 'phone' | 'password' | 'otp';

function SigninContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get('ref') || '';
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<AuthStep>('phone');
  const [phone, setPhone] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isBlocked, setIsBlocked] = useState(false);
  const { checkPassword, sendOTP, loginWithPassword } = useAuthStore();
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const [isMobileDevice, setIsMobileDevice] = useState(false);

  useEffect(() => {
    setIsMobileDevice(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
  }, []);

  // et:// یک deep-link است — در دسکتاپ هیچ کاری نمی‌کند. در موبایل هم اگر
  // ایتا نصب نباشد صفحه فقط بدون خطا "هیچ کاری نمی‌کند". برای همین به‌جای
  // اتکا به navigate ساده، تلاش برای باز شدن اپ را با یک fallback به صفحه
  // دانلود/معرفی وب همراه می‌کنیم — اگر تا ۱۵۰۰ میلی‌ثانیه دیگر صفحه هنوز
  // در فوکوس بود (یعنی اپ باز نشد)، به‌جای آن به لینک وب هدایت می‌کنیم.
  const handleEitaaDeepLink = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const fallbackTimer = setTimeout(() => {
      window.location.href = 'https://eitaa.com/shaback_app';
    }, 1500);
    const clearFallback = () => clearTimeout(fallbackTimer);
    window.addEventListener('blur', clearFallback, { once: true });
    document.addEventListener(
      'visibilitychange',
      () => document.hidden && clearFallback(),
      { once: true },
    );
    window.location.href = 'et://resolve?domain=shaback_app';
  }, []);

  useEffect(() => {
    phoneInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (step === 'password') {
      passwordInputRef.current?.focus();
    }
  }, [step]);

  useEffect(() => {
    // If phone is empty but we're on password step, go back to phone step
    if (step === 'password' && !phone) {
      setStep('phone');
    }
  }, [step, phone]);

  const buildFallbackMessage = (source: string, err: any) => {
    const status = err?.response?.status;
    const detail = translateErrorMessage(err);
    
    if (status === 503 || String(detail).includes('موقتاً غیرفعال')) {
      if (source === 'otp') {
        return `${detail} پیشنهاد: از ورود با پسورد استفاده کنید.`;
      }
      if (source === 'password') {
        return `${detail} پیشنهاد: از رمز یکبار مصرف پیامکی استفاده کنید.`;
      }
      return `${detail} پیشنهاد: از رمز یکبار مصرف پیامکی یا ورود با پسورد استفاده کنید.`;
    }
    
    return detail;
  };

  const phoneSchema = z.object({
    phone: z
      .string()
      .min(11, { message: t('auth.validation.phone_required') })
      .max(11, { message: t('auth.validation.phone_required') })
      .regex(/^09[0-9]{9}$/, { message: t('auth.validation.phone_invalid') }),
  });

  type PhoneSchemaType = z.infer<typeof phoneSchema>;
  const form = useForm<PhoneSchemaType>({
    resolver: zodResolver(phoneSchema),
    defaultValues: {
      phone: '',
    },
  });

  const passwordSchema = z.object({
    password: z
      .string()
      .min(1, { message: t('auth.login.password_required') }),
  });

  type PasswordSchemaType = z.infer<typeof passwordSchema>;
  const passwordForm = useForm<PasswordSchemaType>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      password: '',
    },
  });

  async function onPhoneSubmit(values: PhoneSchemaType) {
    setIsProcessing(true);
    setError(null);

    try {
      const hasPassword = await checkPassword(values.phone);
      setPhone(values.phone);
      
      if (hasPassword) {
        setStep('password');
      } else {
        await sendOTP(values.phone, 'sms');
        toast.success(t('auth.messages.otp_sent'));
        const refParam = refCode ? `&ref=${refCode}` : '';
        router.push(`/verify-otp?phone=${values.phone}&channel=sms${refParam}`);
      }
    } catch (err: any) {
      const fallbackMessage = buildFallbackMessage('otp', err);
      const errorMessage = fallbackMessage || t('auth.messages.otp_error');
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  }

  async function onPasswordSubmit(values: PasswordSchemaType) {
    setIsProcessing(true);
    setError(null);

    try {
      await loginWithPassword(phone, values.password);
      toast.success(t('auth.login.success'));
      router.push('/dashboard');
    } catch (err: any) {
      const status = err?.response?.status;
      const fallbackMessage = buildFallbackMessage('password', err);
      const errorMessage = fallbackMessage || t('auth.login.password_error');
      setError(errorMessage);
      
      // Handle rate limiting
      if (status === 429) {
        setIsBlocked(true);
        setFailedAttempts(5); // Max attempts reached
      } else if (status === 401) {
        const newAttempts = failedAttempts + 1;
        setFailedAttempts(newAttempts);
        if (newAttempts >= 5) {
          setIsBlocked(true);
        }
      }
      
      toast.error(errorMessage);
      // Clear password field on error
      passwordForm.setValue('password', '');
    } finally {
      setIsProcessing(false);
    }
  }

  function handleBackToPhone() {
    setStep('phone');
    setError(null);
    setFailedAttempts(0);
    setIsBlocked(false);
    passwordForm.reset();
  }

  return (
    <div className="block w-full space-y-5">
        <div className="space-y-1.5 pb-3">
          <h1 className="text-2xl font-semibold tracking-tight text-center">
            {t('auth.login.title')}
          </h1>
          <p className="text-sm text-muted-foreground text-center">
            {step === 'phone' && t('auth.login.subtitle')}
            {step === 'password' && t('auth.login.password_subtitle')}
          </p>
        </div>

        <Alert size="sm" close={false}>
          <AlertIcon>
            <RiErrorWarningFill className="text-primary" />
          </AlertIcon>
          <AlertTitle className="text-accent-foreground">
            {step === 'phone' && t('auth.login.phone_hint')}
            {step === 'password' && t('auth.login.password_hint')}
          </AlertTitle>
        </Alert>

        {error && (
          <Alert variant="destructive">
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        )}
        
        {step === 'password' && failedAttempts > 0 && !isBlocked && (
          <Alert variant="warning">
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle>
              {t('auth.login.attempts_remaining', { count: 5 - failedAttempts })}
            </AlertTitle>
          </Alert>
        )}

        {step === 'phone' && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onPhoneSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('auth.labels.phone')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="09123456789"
                      {...field}
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={11}
                      ref={phoneInputRef}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isProcessing} className="w-full">
              {isProcessing && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
              {t('auth.login.button_next')}
            </Button>
          </form>
        </Form>
        )}

        {step === 'password' && (
          <Form {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
              <div className="text-sm text-muted-foreground mb-4">
                {t('auth.labels.phone')}: <span className="font-medium text-foreground">{phone}</span>
              </div>
              <FormField
                control={passwordForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('auth.login.password_label')}</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={t('auth.login.password_placeholder')}
                        {...field}
                        ref={passwordInputRef}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isProcessing || isBlocked} className="w-full">
                {isProcessing && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
                {t('auth.login.button_submit')}
              </Button>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant={isBlocked ? "primary" : "outline"}
                  disabled={isProcessing}
                  className="w-full"
                  asChild
                >
                  <Link href={`/reset-password?phone=${phone}`}>{t('auth.login.forgot_password')}</Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleBackToPhone}
                  disabled={isProcessing}
                  className="w-full"
                >
                  {t('auth.login.back')}
                </Button>
              </div>
            </form>
          </Form>
        )}

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">{t('auth.login.or_divider')}</span>
          </div>
        </div>

        {isMobileDevice ? (
          <Button
            variant="outline"
            type="button"
            className="w-full"
            onClick={handleEitaaDeepLink}
          >
            <Image
              src="/media/brand-logos/eitaa.svg"
              alt="Eitaa"
              width={20}
              height={20}
            />
            {t('auth.login.eitaa_button')}
          </Button>
        ) : (
          <Alert variant="secondary" className="text-start">
            <AlertIcon>
              <RiErrorWarningFill />
            </AlertIcon>
            <AlertTitle>
              {t('auth.login.eitaa_hint_before')}{' '}
              <span className="font-semibold">@shaback_app</span>{' '}
              {t('auth.login.eitaa_hint_after')}
            </AlertTitle>
          </Alert>
        )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <LoaderCircleIcon className="size-8 animate-spin text-primary" />
      </div>
    }>
      <SigninContent />
    </Suspense>
  );
}
