// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/backup-and-recovery/page.tsx
'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/providers/settings-provider';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { AccountBackupAndRecoveryContent } from '@/app/(protected)/account/security/backup-and-recovery/content';

export default function AccountBackupAndRecoveryPage() {
  const { t } = useTranslation();
  const { settings } = useSettings();

  return (
    <Fragment>
      {settings?.layout === 'demo1' && (
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarPageTitle />
              <ToolbarDescription>
                {t('account.security.backup.toolbarDescription')}
              </ToolbarDescription>
            </ToolbarHeading>
            <ToolbarActions>
              <Button variant="outline">
                <Link href="/account/security/overview">
                  {t('account.security.backup.securityOverview')}
                </Link>
              </Button>
            </ToolbarActions>
          </Toolbar>
        </Container>
      )}
      <Container>
        <AccountBackupAndRecoveryContent />
      </Container>
    </Fragment>
  );
}
