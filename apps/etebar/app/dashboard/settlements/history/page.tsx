'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/visitors/page.tsx

import { Fragment, useState } from 'react'
import Link from 'next/link'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { PayrollHistoryTab } from './components/payroll-history-tab'
import { SupplierHistoryTab } from './components/supplier-history-tab'

export default function SettlementsHistoryPage() {
  const [activeTab, setActiveTab] = useState('payroll')

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تاریخچه تسویه‌ها</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" asChild>
              <Link href="/dashboard/settlements">
                <KeenIcon icon="arrow-right" />
                بازگشت به تسویه مالی
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="payroll">تاریخچه کسر حقوق</TabsTrigger>
            <TabsTrigger value="suppliers">تاریخچه تسویه فروشگاه‌ها</TabsTrigger>
          </TabsList>

          <TabsContent value="payroll">
            <PayrollHistoryTab />
          </TabsContent>

          <TabsContent value="suppliers">
            <SupplierHistoryTab />
          </TabsContent>
        </Tabs>
      </Container>
    </Fragment>
  )
}
