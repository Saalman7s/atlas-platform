// فاز ۲۴ گام ۳ / کارت ۳۲ — نوار تب دفاتر (روزنامه · کل · معین).
// Source: apps/bazaar/app/(protected)/purchases/components/purchase-list.tsx (الگوی TabsList/TabsTrigger)
//
// کلید تعریف را عوض می‌کند، نه یک جدول مستقل — ت۴۸.
// navigation با Link (URL searchParams) تا page.tsx server component بماند.
'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'

const TABS = [
  { value: 'journal', label: 'دفتر روزنامه' },
  { value: 'ledger', label: 'دفتر کل' },
  { value: 'moin', label: 'دفتر معین' },
] as const

export function LedgersTabBar({ activeTab }: { activeTab: string }) {
  return (
    <div className="flex gap-1 border-b border-border mb-4 pb-0">
      {TABS.map((tab) => (
        <Link
          key={tab.value}
          href={`?tab=${tab.value}`}
          className={cn(
            'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
            activeTab === tab.value
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  )
}
