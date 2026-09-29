// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/plain/components/getting-started.tsx
'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';

interface ChannelsEmptyStateProps {
  connectPath?: string;
}

export function ChannelsEmptyState({ connectPath = '/channels/connect' }: ChannelsEmptyStateProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardContent className="lg:py-9">
        <div className="flex justify-center pb-5">
          <img
            src={toAbsoluteUrl('/media/illustrations/11.svg')}
            className="dark:hidden max-h-[170px]"
            alt={t('channels.emptyState.imageAlt')}
          />
          <img
            src={toAbsoluteUrl('/media/illustrations/11-dark.svg')}
            className="light:hidden max-h-[170px]"
            alt={t('channels.emptyState.imageAlt')}
          />
        </div>
        <div className="text-lg font-medium text-mono text-center">
          {t('channels.emptyState.title')}
        </div>
        <div className="flex items-center justify-center gap-1">
          <span className="text-sm text-secondary-foreground">
            {t('channels.emptyState.subtitle')}
          </span>
          <Link
            href={connectPath}
            className="text-sm font-medium link"
          >
            {t('channels.emptyState.cta')}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
