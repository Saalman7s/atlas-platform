'use client';

import { Faq } from '@/app/components/partials/common/faq';
import { Help } from '@/app/components/partials/common/help';
import { BillingDataProvider } from '@/app/(protected)/workspace/billing/shared/billing-context';
import { Plans } from './components';

export function AccountPlansContent() {
  return (
    <BillingDataProvider>
      <div className="grid gap-5 lg:gap-7.5">
        <Plans />
        <Faq />
        <Help />
      </div>
    </BillingDataProvider>
  );
}
