'use client';

import { Fragment } from 'react';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/providers/settings-provider';
import { Container } from '@/components/common/container';
import { ProfileDefaultContent } from './content';

export const dynamic = 'force-dynamic';

export default function AccountProfilePage() {
  const { t } = useTranslation();
  const { settings } = useSettings();

  return (
    <Fragment>
      {settings?.layout === 'main' && (
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarPageTitle text={t('account.profile.pageTitle')} />
            </ToolbarHeading>
          </Toolbar>
        </Container>
      )}
      <Container>
        <ProfileDefaultContent />
      </Container>
    </Fragment>
  );
}
