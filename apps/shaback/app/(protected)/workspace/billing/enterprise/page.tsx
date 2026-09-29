'use client';

import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import { AccountEnterpriseContent } from '@/app/(protected)/workspace/billing/enterprise/content';
import { BillingToolbar } from '@/app/(protected)/workspace/billing/shared/components/billing-toolbar';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';

export default function AccountEnterprisePage() {
  const { t } = useTranslation();

  return (
    <>
      <WorkspacePageNavbar />
      <Container>
        <BillingToolbar
          title={t('workspace.billing.enterprise.page.title')}
          description={t('workspace.billing.enterprise.page.description')}
          primaryHref="/workspace/billing/plans"
          primaryLabel={t('workspace.billing.enterprise.page.primaryLabel')}
        />
        <AccountEnterpriseContent />
      </Container>
    </>
  );
}
