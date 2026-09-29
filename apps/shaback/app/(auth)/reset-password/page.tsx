'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, LoaderCircleIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { api } from '@/lib/axios';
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
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';

type Step = 'confirm' | 'otp' | 'password';

function ResetPasswordContent() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();
  const phoneFromUrl = searchParams.get('phone') || '';
  const [step, setStep] = useState<Step>('confirm');
  const [phone, setPhone] = useState(phoneFromUrl);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [countdown, setCountdown] = useState(120);

  const otpRef = useRef<HTMLInputElement>(null);

  // Password form
  const passwordSchema = z
    .object({
      new_password: z
        .string()
        .min(8, { message: t('auth.resetPassword.validation.passwordMinLength') }),
      confirm_password: z.string(),
    })
    .refine((data) => data.new_password === data.confirm_password, {
      message: t('auth.resetPassword.validation.passwordMismatch'),
      path: ['confirm_password'],
    });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { new_password: '', confirm_password: '' },
  });

  // Countdown timer for OTP resend
  useEffect(() => {
    if (step === 'otp' && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setCanResend(true);
    }
  }, [countdown, step]);

  // Auto-focus OTP input
  useEffect(() => {
    if (step === 'otp') {
      otpRef.current?.focus();
    }
  }, [step]);

  // Auto-submit OTP when complete
  useEffect(() => {
    if (otp.length === 6) {
      handleVerifyOTP();
    }
  }, [otp]);

  // Step 1: Confirm and Send OTP
  async function handleConfirmAndSendOTP() {
    setIsProcessing(true);
    setError(null);

    try {
      await api.post('/api/v1/auth/password/forgot/send-otp', {
        phone,
        channel: 'sms',
      });

      setStep('otp');
      setCountdown(120);
      setCanResend(false);
      toast.success(t('auth.resetPassword.messages.otpSent'));
    } catch (err: any) {
      const errorMessage =
        translateErrorMessage(err) || t('auth.resetPassword.messages.otpSendError');
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  }

  // Step 2: Verify OTP
  async function handleVerifyOTP() {
    if (otp.length !== 6) return;

    setIsProcessing(true);
    setError(null);

    try {
      await api.post('/api/v1/auth/password/forgot/verify-otp', {
        phone,
        otp,
      });

      setStep('password');
      toast.success(t('auth.resetPassword.messages.otpValid'));
    } catch (err: any) {
      const errorMessage = translateErrorMessage(err) || t('auth.resetPassword.messages.otpInvalid');
      setError(errorMessage);
      toast.error(errorMessage);
      setOtp('');
      // Expired or attempts exhausted: let the user resend right away instead
      // of waiting out the countdown for a code that can no longer work.
      const detail = err?.response?.data?.detail || '';
      if (detail.includes('منقضی') || detail.includes('بیش از حد مجاز')) {
        setCanResend(true);
      }
    } finally {
      setIsProcessing(false);
    }
  }

  // Step 3: Reset Password
  async function handleResetPassword(values: z.infer<typeof passwordSchema>) {
    setIsProcessing(true);
    setError(null);

    try {
      await api.post('/api/v1/auth/password/forgot/reset', {
        phone,
        otp,
        new_password: values.new_password,
      });

      toast.success(t('auth.resetPassword.messages.resetSuccess'));
      router.push('/signin');
    } catch (err: any) {
      console.error('Reset password error:', err);
      const errorMessage =
        translateErrorMessage(err) || t('auth.resetPassword.messages.resetError');
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  }

  // Resend OTP
  async function handleResendOTP() {
    if (!canResend) return;

    setIsProcessing(true);
    setError(null);

    try {
      await api.post('/api/v1/auth/password/forgot/send-otp', {
        phone,
        channel: 'sms',
      });

      toast.success(t('auth.resetPassword.messages.resendSuccess'));
      setCountdown(120);
      setCanResend(false);
      setOtp('');
    } catch (err: any) {
      toast.error(translateErrorMessage(err) || t('auth.resetPassword.messages.resendError'));
    } finally {
      setIsProcessing(false);
    }
  }

  const formatCountdown = () => {
    const minutes = Math.floor(countdown / 60);
    const seconds = countdown % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">
          {t('auth.resetPassword.title')}
        </h1>
        <p className="text-sm text-muted-foreground text-center">
          {step === 'confirm' && (
            <>
              {t('auth.resetPassword.subtitleConfirmBefore')}{' '}
              <span className="font-semibold" dir="ltr">
                {phone}
              </span>{' '}
              {t('auth.resetPassword.subtitleConfirmAfter')}
            </>
          )}
          {step === 'otp' && t('auth.resetPassword.subtitleOtp')}
          {step === 'password' && t('auth.resetPassword.subtitlePassword')}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertIcon>
            <AlertCircle className="size-4" />
          </AlertIcon>
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {/* Step 1: Confirm Send OTP */}
      {step === 'confirm' && (
        <div className="space-y-4">
          <Button
            onClick={handleConfirmAndSendOTP}
            className="w-full"
            disabled={isProcessing}
          >
            {isProcessing && (
              <LoaderCircleIcon className="ml-2 size-4 animate-spin" />
            )}
            {t('auth.resetPassword.sendOtpButton')}
          </Button>

          <div className="text-center">
            <Link
              href="/signin"
              className="text-sm text-primary hover:underline inline-flex items-center gap-1"
            >
              {t('auth.resetPassword.backToSignin')}
              <ArrowRight className="size-3" />
            </Link>
          </div>
        </div>
      )}

      {/* Step 2: OTP Verification */}
      {step === 'otp' && (
        <div className="space-y-4">
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              {t('auth.resetPassword.otpSentTo')} <span className="font-semibold">{phone}</span>{' '}
              {t('auth.resetPassword.otpSentSuffix')}
            </p>
          </div>

          <div dir="ltr" className="flex flex-col items-center gap-4">
            <InputOTP
              ref={otpRef}
              maxLength={6}
              value={otp}
              onChange={setOtp}
              disabled={isProcessing}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <div className="text-center space-y-2">
            {!canResend ? (
              <p className="text-sm text-muted-foreground">
                {t('auth.resetPassword.resendIn')} {formatCountdown()}
              </p>
            ) : (
              <Button
                type="button"
                variant="ghost"
                onClick={handleResendOTP}
                disabled={isProcessing}
              >
                {t('auth.resetPassword.resendButton')}
              </Button>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setStep('confirm');
              setOtp('');
              setError(null);
            }}
            disabled={isProcessing}
            className="w-full"
          >
            {t('auth.resetPassword.back')}
          </Button>
        </div>
      )}

      {/* Step 3: New Password */}
      {step === 'password' && (
        <Form {...passwordForm}>
          <form
            onSubmit={passwordForm.handleSubmit(handleResetPassword)}
            className="space-y-4"
          >
            <FormField
              control={passwordForm.control}
              name="new_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('auth.resetPassword.newPasswordLabel')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      placeholder={t('auth.resetPassword.newPasswordPlaceholder')}
                      disabled={isProcessing}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={passwordForm.control}
              name="confirm_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('auth.resetPassword.confirmPasswordLabel')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      placeholder={t('auth.resetPassword.confirmPasswordPlaceholder')}
                      disabled={isProcessing}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={isProcessing}>
              {isProcessing && (
                <LoaderCircleIcon className="ml-2 size-4 animate-spin" />
              )}
              {t('auth.resetPassword.submitButton')}
            </Button>
          </form>
        </Form>
      )}
    </div>
  );
}

export default function Page() {
  const { t } = useTranslation();
  return (
    <Suspense fallback={<div>{t('auth.resetPassword.loading')}</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
