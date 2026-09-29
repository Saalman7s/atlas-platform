'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Container } from '@/components/common/container';

interface ChannelPlatformShellProps {
  title: string;
  description: string;
  logo: string;
}

function getDefaultSteps(t: TFunction): string[] {
  return [
    t('channels.platformShell.steps.prepare'),
    t('channels.platformShell.steps.enterId'),
    t('channels.platformShell.steps.testAndSave'),
  ];
}

export function ChannelPlatformShell({
  title,
  description,
  logo,
}: ChannelPlatformShellProps) {
  const { t } = useTranslation();
  const defaultSteps = getDefaultSteps(t);
  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={title} />
            <ToolbarDescription>{description}</ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/channels/connect">{t('channels.platformShell.back')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Card>
          <CardHeader className="flex flex-row items-center gap-3">
            <div className="flex items-center justify-center size-12 rounded-lg bg-muted/40 overflow-hidden border border-border">
              <img
                src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
                className="size-full object-cover"
                alt={title}
              />
            </div>
            <div className="space-y-1">
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm text-secondary-foreground">
            <div>{t('channels.platformShell.guideTitle')}</div>
            <div className="grid gap-2">
              {defaultSteps.map((step) => (
                <span key={step}>• {step}</span>
              ))}
            </div>
            <div className="text-xs text-muted-foreground">
              {t('channels.platformShell.comingSoonNotice')}
            </div>
          </CardContent>
        </Card>
      </Container>
    </Fragment>
  );
}
