'use client';

import { useAuthStore } from '@/store/authStore';
import { LoaderCircleIcon } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export default function GapOAuthCallbackPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const completeGapOAuth = useAuthStore((s) => s.completeGapOAuth);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const exchangeCode = searchParams.get('exchange_code');
    if (!exchangeCode) {
      setError(t('auth.gapCallback.exchangeCodeNotFound'));
      return;
    }

    completeGapOAuth(exchangeCode)
      .then(() => {
        toast.success(t('auth.gapCallback.loginSuccess'));
        router.replace('/dashboard');
      })
      .catch((err: any) => {
        setError(err?.response?.data?.detail || t('auth.gapCallback.loginFailed'));
      });
  }, [completeGapOAuth, router, searchParams, t]);

  return (
    <div className="mx-auto flex min-h-[40vh] max-w-md flex-col items-center justify-center gap-3 text-center">
      <LoaderCircleIcon className="size-6 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">{t('auth.gapCallback.signingIn')}</p>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
