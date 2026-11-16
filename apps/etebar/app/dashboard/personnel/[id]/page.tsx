'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx

import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { AboutCard } from './components/about-card';
import { WorkExperienceCard } from './components/work-experience-card';
import { BankInfoCard } from './components/bank-info-card';
import { CreditSummaryCard } from './components/credit-summary-card';
import { IntroductionSummaryCard } from './components/introduction-summary-card';
import { PurchaseRequestSummaryCard } from './components/purchase-request-summary-card';
import { InstallmentSummaryCard } from './components/installment-summary-card';
import { usePersonnelContext } from './components/personnel-context';
import { RosterCard } from './components/roster-card';
import { IdentityCard } from './components/identity-card';

export default function PersonnelProfilePage() {
  const { personnel } = usePersonnelContext();

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      {/* min-w-0: grid children default to min-width:auto which lets content blow
          out the column; min-w-0 restores the CSS-grid overflow contract */}
      <div className="col-span-1 min-w-0">
        <div className="grid gap-5 lg:gap-7.5 min-w-0">
          <RosterCard personnel={personnel as any} />
          <IdentityCard personnel={personnel as any} />
          <AboutCard personnel={personnel as any} />
          <WorkExperienceCard personnel={personnel as any} />
          <BankInfoCard personnel={personnel as any} />
        </div>
      </div>
      <div className="col-span-2 min-w-0">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <CreditSummaryCard personnelId={personnel.id} />
          <IntroductionSummaryCard personnelId={personnel.id} />
          <PurchaseRequestSummaryCard personnelId={personnel.id} />
          <InstallmentSummaryCard personnelId={personnel.id} />
        </div>
      </div>
    </div>
  );
}
