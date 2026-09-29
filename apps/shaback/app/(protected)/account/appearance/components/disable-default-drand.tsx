'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';

const DisableDefaultBrand = () => {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center flex-wrap lg:flex-nowrap gap-1.5">
          <CardTitle>{t('account.appearance.disableBranding.cardTitle')}</CardTitle>
          <Badge size="sm" variant="primary" appearance="light">
            {t('account.appearance.disableBranding.proBadge')}
          </Badge>
        </div>
      </CardHeader>
      <ComingSoonOverlay>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <p className="text-sm text-secondary-foreground">
              {t('account.appearance.disableBranding.description')}
            </p>
            <div>
              <Button mode="link" underlined="dashed">
                <Link href="#">{t('account.appearance.disableBranding.viewPlans')}</Link>
              </Button>
            </div>
          </div>
          <Switch size="sm" />
        </CardContent>
      </ComingSoonOverlay>
      <CardFooter className="justify-center">
        <Button variant="outline">
          {t('account.appearance.disableBranding.updateButton')}
        </Button>
      </CardFooter>
    </Card>
  );
};

export { DisableDefaultBrand };
