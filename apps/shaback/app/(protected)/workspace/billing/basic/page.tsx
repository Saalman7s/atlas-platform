'use client';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import { AccountBasicContent } from '@/app/(protected)/workspace/billing/basic/content';
import { BillingToolbar } from '@/app/(protected)/workspace/billing/shared/components/billing-toolbar';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';

export default function AccountBasicPage() {
  const { t } = useTranslation();

  return (
    <Fragment>
      <WorkspacePageNavbar />
      <Container>
        <BillingToolbar
          title={t('workspace.billing.basic.page.title')}
          description={t('workspace.billing.basic.page.description')}
          primaryHref="/workspace/billing/plans"
          primaryLabel={t('workspace.billing.basic.page.primaryLabel')}
        />
        <AccountBasicContent />
      </Container>
    </Fragment>
  );
}
