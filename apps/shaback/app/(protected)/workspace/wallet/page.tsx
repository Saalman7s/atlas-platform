// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/notifications/page.tsx (closest page shell — Metronic has no dedicated wallet template) + workspace/billing/basic/page.tsx (WorkspacePageNavbar pattern for workspace-scoped pages)
'use client';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Container } from '@/components/common/container';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';
import { WorkspaceWalletContent } from './content';

export default function WorkspaceWalletPage() {
  const { t } = useTranslation();

  return (
    <Fragment>
      <WorkspacePageNavbar />
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle />
            <ToolbarDescription>
              {t('workspace.wallet.page.description')}
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
        <WorkspaceWalletContent />
      </Container>
    </Fragment>
  );
}
