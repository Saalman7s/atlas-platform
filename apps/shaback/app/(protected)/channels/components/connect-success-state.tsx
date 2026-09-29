'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

interface ConnectSuccessCta {
  href: string;
  label: string;
  variant?: 'primary' | 'outline';
}

interface ConnectSuccessStateProps {
  channelName: string;
  ctas: ConnectSuccessCta[];
  extra?: ReactNode;
}

export function ConnectSuccessState({
  channelName,
  ctas,
  extra,
}: ConnectSuccessStateProps) {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <div className="flex items-center justify-center size-16 rounded-full bg-success/15 text-success">
          <CheckCircle2 className="size-8" />
        </div>
        <div>
          <h3 className="text-lg font-semibold mb-1">{t('channels.connectSuccess.title')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('channels.connectSuccess.channelPrefix')}{' '}
            <span className="font-medium text-foreground">{channelName}</span>{' '}
            {t('channels.connectSuccess.channelSuffix')}
          </p>
        </div>
      </div>

      {extra}

      <div className="flex flex-wrap justify-center gap-3">
        {ctas.map((cta) => (
          <Button key={cta.href} asChild variant={cta.variant ?? 'primary'}>
            <Link href={cta.href}>{cta.label}</Link>
          </Button>
        ))}
      </div>
    </div>
  );
}
