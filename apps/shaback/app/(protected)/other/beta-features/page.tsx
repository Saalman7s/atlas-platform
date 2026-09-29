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

export default function OtherBetaFeaturesPage() {
  const { t } = useTranslation();
  const [beta, setBeta] = useState({
    ai_captions: false,
    bulk_publish: true,
    smart_schedule: false,
  });

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('other.betaFeatures.pageTitle')} />
            <ToolbarDescription>{t('other.betaFeatures.pageDescription')}</ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Card>
          <CardHeader>
            <CardTitle>{t('other.betaFeatures.settingsTitle')}</CardTitle>
            <CardDescription>{t('other.betaFeatures.settingsDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <label className="flex items-center justify-between gap-4">
              <span>{t('other.betaFeatures.aiCaptions')}</span>
              <Switch
                checked={beta.ai_captions}
                onCheckedChange={(checked) => setBeta((prev) => ({ ...prev, ai_captions: checked }))}
              />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span>{t('other.betaFeatures.bulkPublish')}</span>
              <Switch
                checked={beta.bulk_publish}
                onCheckedChange={(checked) => setBeta((prev) => ({ ...prev, bulk_publish: checked }))}
              />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span>{t('other.betaFeatures.smartSchedule')}</span>
              <Switch
                checked={beta.smart_schedule}
                onCheckedChange={(checked) => setBeta((prev) => ({ ...prev, smart_schedule: checked }))}
              />
            </label>
          </CardContent>
        </Card>
      </Container>
    </Fragment>
  );
}
