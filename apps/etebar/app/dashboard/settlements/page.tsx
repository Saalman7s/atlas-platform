'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/visitors/page.tsx

import { Fragment, useState } from 'react'
import Link from 'next/link'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { PersonnelSettlementTab } from './components/personnel-settlement-tab'
import { SupplierSettlementTab } from './components/supplier-settlement-tab'
import { BillingPeriodBanner } from './components/billing-period-banner'

export default function SettlementsPage() {
  const [activeTab, setActiveTab] = useState('personnel')

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تسویه مالی</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" asChild>
              <Link href="/dashboard/settlements/history">
                <KeenIcon icon="time" />
                تاریخچه خروجی‌ها
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <BillingPeriodBanner />
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="personnel">کسر از حقوق</TabsTrigger>
            <TabsTrigger value="suppliers">تسویه فروشگاه‌ها</TabsTrigger>
          </TabsList>

          <TabsContent value="personnel">
            <PersonnelSettlementTab />
          </TabsContent>

          <TabsContent value="suppliers">
            <SupplierSettlementTab />
          </TabsContent>
        </Tabs>
      </Container>
    </Fragment>
  )
}
