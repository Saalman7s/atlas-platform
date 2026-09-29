'use client';

import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';

const SKILL_TAG_KEYS = [
  'contentManagement',
  'digitalMarketing',
  'socialNetworks',
  'contentCreation',
  'seo',
  'dataAnalysis',
  'graphicDesign',
  'copywriting',
];

const Tags = () => {
  const { t } = useTranslation();

  return (
    <ComingSoonOverlay>
      <Card>
        <CardHeader>
          <CardTitle>{t('account.profile.tags.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2.5 mb-2">
            {SKILL_TAG_KEYS.map((key) => (
              <Badge key={key} variant="secondary">
                {t(`account.profile.tags.items.${key}`)}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </ComingSoonOverlay>
  );
};

export { Tags };
