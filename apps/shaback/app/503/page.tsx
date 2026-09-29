'use client';

export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { RiCloudOffLine } from '@remixicon/react';
import { Button } from '@/components/ui/button';

export default function ServiceUnavailablePage() {
  const { t } = useTranslation();
  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-background">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-amber-500/10">
          <RiCloudOffLine className="size-10 text-amber-600 dark:text-amber-400" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">{t('pages.error503.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('pages.error503.description')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={() => window.location.reload()} size="lg" className="min-w-[140px]">
            {t('pages.error503.retryButton')}
          </Button>
          <Button asChild variant="outline" size="lg" className="min-w-[140px]">
            <Link href="/">{t('pages.error503.homeButton')}</Link>
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          {t('pages.error503.contactSupport')}
        </p>
      </div>
    </main>
  );
}
