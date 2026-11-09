'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// layout.tsx:143-160 (`Tabs` + `TabsList variant="line"` + `TabsTrigger` with an icon)
//
// Upstream navigates with `router.push` because each tab is its own route and the record is
// fetched on the client. Here all four panels are already rendered on the server and handed in as
// props, so the same `Tabs` markup switches them with `TabsContent` — no navigation, no refetch.
// Panels arrive as `ReactNode` precisely so this client boundary does not pull the panels (and
// their Prisma types and `db` access) into the browser bundle.
import type { ReactNode } from 'react'
import { Badge, KeenIcon, Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'

interface WaybillTabsProps {
  cargo: ReactNode
  delivery: ReactNode
  discrepancies: ReactNode
  sms: ReactNode
  deliveryCount: number
  discrepancyCount: number
  smsCount: number
}

export function WaybillTabs({
  cargo,
  delivery,
  discrepancies,
  sms,
  deliveryCount,
  discrepancyCount,
  smsCount,
}: WaybillTabsProps) {
  const tabs: { value: string; title: string; icon: string; count: number | null; content: ReactNode }[] = [
    { value: 'cargo', title: 'مشخصات بار', icon: 'package', count: null, content: cargo },
    {
      value: 'delivery',
      title: 'تحویل‌گیرنده و امضا',
      icon: 'check-circle',
      count: deliveryCount,
      content: delivery,
    },
    {
      value: 'discrepancies',
      title: 'کسری و مفقودی',
      icon: 'information-2',
      count: discrepancyCount,
      content: discrepancies,
    },
    { value: 'sms', title: 'پیامک‌ها', icon: 'sms', count: smsCount, content: sms },
  ]

  return (
    <Tabs defaultValue="cargo">
      <TabsList variant="line" className="mb-5">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            <KeenIcon icon={tab.icon} className="text-base" />
            <span>{tab.title}</span>
            {tab.count !== null && tab.count > 0 && (
              <Badge size="sm" variant="secondary" className="ms-1">
                {tab.count.toLocaleString('fa-IR')}
              </Badge>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value}>
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
