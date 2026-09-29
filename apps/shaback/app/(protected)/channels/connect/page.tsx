'use client';

import { Fragment, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { ConnectChannelContent } from './content';

function ConnectChannelPageContent() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const isOnboarding = searchParams.get('onboarding') === '1';

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('channels.connectPage.title')} />
            <ToolbarDescription>
              {t('channels.connectPage.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href={isOnboarding ? '/dashboard' : '/channels/all'}>
                {isOnboarding ? t('channels.connectPage.skip') : t('channels.connectPage.back')}
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <ConnectChannelContent />
      </Container>
    </Fragment>
  );
}

function ConnectChannelPageFallback() {
  const { t } = useTranslation();
  return <div>{t('channels.connectPage.loading')}</div>;
}

export default function ConnectChannelPage() {
  return (
    <Suspense fallback={<ConnectChannelPageFallback />}>
      <ConnectChannelPageContent />
    </Suspense>
  );
}
