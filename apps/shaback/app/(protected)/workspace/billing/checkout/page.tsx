// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-client/checkout/order-summary/page.tsx
'use client';

import { Fragment, Suspense } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { CheckoutContent } from './content';

export const dynamic = 'force-dynamic';

export default function BillingCheckoutPage() {
  const { t } = useTranslation();

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('workspace.billing.checkout.page.title')} />
            <ToolbarDescription>
              {t('workspace.billing.checkout.page.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" asChild>
              <Link href="/workspace/billing/enterprise">
                <History size={16} />
                {t('workspace.billing.checkout.page.paymentHistory')}
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Suspense>
          <CheckoutContent />
        </Suspense>
      </Container>
    </Fragment>
  );
}
