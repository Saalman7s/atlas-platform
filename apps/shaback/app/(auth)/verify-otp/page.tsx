'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { translateErrorMessage } from '@/lib/utils/error-translator';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { AlertCircle, LoaderCircleIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';

function VerifyOTPContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const phone = searchParams.get('phone') || '';
  const channel = (searchParams.get('channel') as 'sms' | 'bale' | null) || 'sms';
  const refCode = searchParams.get('ref') || '';

  const [otp, setOtp] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canResend, setCanResend] = useState(false);
  const [countdown, setCountdown] = useState(120);

  const { verifyOTP, sendOTP } = useAuthStore();
  const otpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    otpRef.current?.focus();
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  useEffect(() => {
    if (otp.length === 6) {
      handleVerify();
    }
  }, [otp]);

  const handleVerify = async () => {
    if (!phone) {
      setError(t('auth.verify.errors.phone_missing'));
      return;
    }

    if (otp.length !== 6) {
      setError(t('auth.verify.errors.otp_length'));
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      await verifyOTP(phone, otp, channel);
      const isNewUser = useAuthStore.getState().isNewUser;
      toast.success(t('auth.verify.success'));
      const refParam = refCode ? `&ref=${refCode}` : '';
      router.push(isNewUser ? `/signup?phone=${phone}${refParam}` : '/dashboard');
    } catch (err: any) {
      const errorMessage =
        translateErrorMessage(err) || t('auth.verify.errors.invalid_otp');
      setError(errorMessage);
      toast.error(errorMessage);
      setOtp('');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResend = async () => {
    if (!canResend || !phone) return;

    try {
      await sendOTP(phone, channel);
      toast.success(t('auth.verify.resend_success'));
      setCountdown(120);
      setCanResend(false);
      setOtp('');
      setError(null);
    } catch (err: any) {
      toast.error(translateErrorMessage(err) || t('auth.verify.errors.resend_failed'));
    }
  };

  const formatCountdown = () => {
    const minutes = Math.floor(countdown / 60);
    const seconds = countdown % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">
          {t('auth.verify.title')}
        </h1>
        <p className="text-sm text-muted-foreground text-center">
          {t('auth.verify.subtitle')}{' '}
          <span className="font-semibold" dir="ltr">
            {phone}
          </span>
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertIcon>
            <AlertCircle />
          </AlertIcon>
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      <div dir="ltr" className="flex flex-col items-center gap-4">
        <InputOTP
          maxLength={6}
          value={otp}
          onChange={(value) => setOtp(value)}
        disabled={isProcessing}
         ref={otpRef}
          autoFocus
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

        <p className="text-sm text-muted-foreground">
          {canResend ? (
            <button
              onClick={handleResend}
              className="text-primary hover:underline font-semibold"
            >
              {t('auth.verify.resend_button')}
            </button>
          ) : (
            <>
              {t('auth.verify.resend_timer')}{' '}
              <span className="font-semibold" dir="ltr">
                {formatCountdown()}
              </span>
            </>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        <Button
          onClick={handleVerify}
          disabled={isProcessing || otp.length !== 6}
        >
          {isProcessing ? (
            <LoaderCircleIcon className="size-4 animate-spin" />
          ) : null}
          {t('auth.verify.submit_button')}
        </Button>

        <Button
          variant="outline"
          onClick={() => router.push('/signin')}
          disabled={isProcessing}
        >
          {t('auth.verify.change_phone')}
        </Button>
      </div>
    </div>
  );
}

export default function Page() {
  const { t } = useTranslation();
  return (
    <Suspense fallback={<div>{t('common.messages.loading')}</div>}>
      <VerifyOTPContent />
    </Suspense>
  );
}
