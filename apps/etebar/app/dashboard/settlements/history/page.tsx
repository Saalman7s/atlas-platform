'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/visitors/page.tsx

import { Fragment, useState } from 'react'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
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
            {/* TODO: اضافه کردن دکمه‌های اضافی در صورت نیاز */}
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
