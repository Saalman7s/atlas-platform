'use client';

import { BillingDataProvider } from '@/app/(protected)/workspace/billing/shared/billing-context';
import { BillingSummary } from '@/app/(protected)/workspace/billing/shared/components/billing-summary';
import { Invoicing } from './components';

export function AccountHistoryContent() {
  return (
    <BillingDataProvider>
      <div className="grid gap-5 lg:gap-7.5">
        <BillingSummary />
        <Invoicing />
      </div>
    </BillingDataProvider>
  );
}
