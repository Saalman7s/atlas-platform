// پوستهٔ نمایشی CRM — کارت ۰۲: بدنهٔ پروندهٔ مشتری (سرصفحه + سه تب).
//
// 🔴 داده فقط از hook می‌آید (`useCustomer` — مالکیت کارت ۰۱)؛ این فایل و تب‌هایش
// هیچ‌وقت `demo-data` را مستقیم import نمی‌کنند. با باز شدن فاز ۸ تنها بدنهٔ آن
// hook عوض می‌شود و این‌جا دست نمی‌خورد.
//
// Source: apps/bazaar/app/(protected)/production/components/production-detail.tsx
// (کامپوننت کلاینتِ جزئیات که `id` می‌گیرد، hook را صدا می‌زند و سه حالت
// «در حال بارگذاری / یافت نشد / داده» را از هم جدا می‌کند) + نوار تب‌ها از
// apps/bazaar/app/(protected)/purchases/components/purchase-list.tsx
// (همان Tabs/TabsList/TabsTrigger، که خودش از تب‌های صفحهٔ جزئیات مترونیک آمده).
'use client'

import { useState } from 'react'
import { EmptyState, KeenIcon, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import { useCustomer } from '../../hooks/use-customer'
import { CustomerAccountTab } from './customer-account-tab'
import { CustomerHeader } from './customer-header'
import { CustomerHistoryTab } from './customer-history-tab'
import { CustomerOverviewTab } from './customer-overview-tab'

const TABS = [
  { value: 'overview', label: 'نمای کلی', icon: 'chart-line-up-2' },
  { value: 'history', label: 'سابقهٔ خرید', icon: 'bill' },
  { value: 'account', label: 'حساب', icon: 'wallet' },
] as const

type TabValue = (typeof TABS)[number]['value']

export function CustomerDetail({ id }: { id: string }) {
  // وضعیت تب، حالت محلی است و نه query-string: صفحه‌ای که خودش داده‌اش را دارد
  // نباید برای عوض‌کردن تب از router عبور کند (پرش و re-render بی‌دلیل).
  const [tab, setTab] = useState<TabValue>('overview')
  const { data: customer, isLoading, isError } = useCustomer(id)

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      </div>
    )
  }

  // ⚠️ «یافت نشد» و «خطا» عمداً دو پیام جدا دارند. hook برای شناسهٔ ناشناس
  // `null` برمی‌گرداند و throw نمی‌کند، پس این تفکیک در فاز ۸ هم سر جایش می‌ماند.
  if (isError) {
    return (
      <EmptyState
        title="پروندهٔ مشتری خوانده نشد"
        description="دوباره تلاش کنید؛ اگر تکرار شد، صفحه را بازآوری کنید."
        art="inbox"
        actionLabel="بازگشت به فهرست مشتریان"
        actionHref="/customers"
      />
    )
  }

  if (!customer) {
    return (
      <EmptyState
        title="مشتری یافت نشد"
        description={`شناسهٔ «${id}» در فهرست مشتریان نیست — ممکن است نشانی اشتباه تایپ شده باشد.`}
        art="search"
        actionLabel="بازگشت به فهرست مشتریان"
        actionHref="/customers"
      />
    )
  }

  return (
    <div className="space-y-5">
      <CustomerHeader customer={customer} />

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabValue)} className="space-y-5">
        <TabsList variant="line" size="md" className="w-full justify-start overflow-x-auto">
          {TABS.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              <KeenIcon icon={item.icon} />
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview">
          <CustomerOverviewTab customer={customer} />
        </TabsContent>
        <TabsContent value="history">
          <CustomerHistoryTab customer={customer} />
        </TabsContent>
        <TabsContent value="account">
          <CustomerAccountTab customer={customer} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
