'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ChannelPlatform } from '@/types';
import { getPlatformLabels } from '../content';

interface GuideStep {
  title: string;
  description: React.ReactNode;
}

interface PlatformGuidePageProps {
  platform: ChannelPlatform;
  title?: string;
  description?: string;
  steps: GuideStep[];
}

export function PlatformGuidePage({
  platform,
  title,
  description,
  steps,
}: PlatformGuidePageProps) {
  const { t } = useTranslation();
  const label = getPlatformLabels(t)[platform] ?? platform;
  const pageTitle = title ?? t('channels.guidePage.defaultTitle', { label });
  const pageDescription = description ?? t('channels.guidePage.defaultDescription');

  return (
    <Container className="space-y-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={pageTitle} />
          <ToolbarDescription>{pageDescription}</ToolbarDescription>
        </ToolbarHeading>
        <ToolbarActions>
          <Button asChild variant="outline">
            <Link href={`/channels/${platform}/connect`}>{t('channels.guidePage.back')}</Link>
          </Button>
        </ToolbarActions>
      </Toolbar>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('channels.guidePage.stepsTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-secondary-foreground">
          <ol className="space-y-4 list-decimal list-inside">
            {steps.map((step, index) => (
              <li key={index} className="space-y-2">
                <div className="text-foreground font-medium">{step.title}</div>
                <div className="leading-6">{step.description}</div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </Container>
  );
}
