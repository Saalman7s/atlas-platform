'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/visitors/page.tsx

import { Fragment, useState } from 'react'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { PersonnelSettlementTab } from './components/personnel-settlement-tab'
import { SupplierSettlementTab } from './components/supplier-settlement-tab'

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
            {/* TODO: اضافه کردن دکمه‌های اضافی در صورت نیاز */}
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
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
