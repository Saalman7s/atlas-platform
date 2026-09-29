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
import { AccountUserProfileContent } from './content';

export default function AccountEditProfilePage() {
  const { t } = useTranslation();
  const { settings } = useSettings();

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('account.editProfile.pageTitle')} />
          </ToolbarHeading>
        </Toolbar>
        <AccountUserProfileContent />
      </Container>
    </Fragment>
  );
}
