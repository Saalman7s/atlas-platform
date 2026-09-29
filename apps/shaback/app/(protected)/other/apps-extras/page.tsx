'use client';

import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

export default function OtherAppsExtrasPage() {
  const { t } = useTranslation();
  const [apps, setApps] = useState({
    webhook: true,
    analytics: true,
    marketplace: false,
  });

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('other.appsExtras.pageTitle')} />
            <ToolbarDescription>{t('other.appsExtras.pageDescription')}</ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Card>
          <CardHeader>
            <CardTitle>{t('other.appsExtras.cardTitle')}</CardTitle>
            <CardDescription>{t('other.appsExtras.cardDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <label className="flex items-center justify-between gap-4">
              <span>{t('other.appsExtras.webhook')}</span>
              <Switch
                checked={apps.webhook}
                onCheckedChange={(checked) => setApps((prev) => ({ ...prev, webhook: checked }))}
              />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span>{t('other.appsExtras.analytics')}</span>
              <Switch
                checked={apps.analytics}
                onCheckedChange={(checked) => setApps((prev) => ({ ...prev, analytics: checked }))}
              />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span>{t('other.appsExtras.marketplace')}</span>
              <Switch
                checked={apps.marketplace}
                onCheckedChange={(checked) => setApps((prev) => ({ ...prev, marketplace: checked }))}
              />
            </label>
          </CardContent>
        </Card>
      </Container>
    </Fragment>
  );
}
