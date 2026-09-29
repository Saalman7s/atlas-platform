'use client';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import { AccountHistoryContent } from '@/app/(protected)/workspace/billing/history/content';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';
import { BillingToolbar } from '@/app/(protected)/workspace/billing/shared/components/billing-toolbar';

export default function AccountHistoryPage() {
  const { t } = useTranslation();

  return (
    <Fragment>
      <WorkspacePageNavbar />
      <Container>
        <BillingToolbar
          title={t('workspace.billing.history.page.title')}
          description={t('workspace.billing.history.page.description')}
          primaryHref="/workspace/billing/basic"
          primaryLabel={t('workspace.billing.history.page.primaryLabel')}
        />
        <AccountHistoryContent />
      </Container>
    </Fragment>
  );
}
