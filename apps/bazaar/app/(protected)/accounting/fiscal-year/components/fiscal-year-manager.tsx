// Source: apps/bazaar/app/(protected)/accounting/books/page.tsx (فاز ۲۴ کارت ۴، همان الگو)
// + بج «دفتر فعال» از apps/bazaar/components/layouts/layout-14/components/book-switcher.tsx
// (همان queryKey، تا کش مشترک شود) — تقویتِ ت۳ در pack: «رابط کاربری باید همیشه و
// بدون ابهام نشان دهد کاربر در کدام دفتر ایستاده»؛ سوییچر هدر این را عمومی می‌کند،
// این بج همان چیز را در محلی که خطا گران‌تر است (ثبت دورهٔ مالی) هم تکرار می‌کند.
'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Badge, Button, KeenIcon, Skeleton } from '@atlas/ui'
import { FiscalYearFormSheet } from './fiscal-year-form-sheet'
import { FiscalYearList } from './fiscal-year-list'

interface ActiveBookSet {
  id: string
  code: string
  name: string
  isOfficial: boolean
}

async function api(url: string) {
  const res = await fetch(url)
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطای سرور')
  return json
}

export function FiscalYearManager() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  // همان queryKey که BookSwitcher استفاده می‌کند — سوییچ دفتر در هدر (window.location.reload)
  // این صفحه را هم تازه می‌کند، پس نیازی به invalidate دستی این‌جا نیست.
  const { data: activeData } = useQuery<{ success: boolean; data: ActiveBookSet | null }>({
    queryKey: ['bazaar-active-book-set'],
    queryFn: () => api('/api/book-sets/active'),
  })
  const activeBookSet = activeData?.data

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>دورهٔ مالی این دفتر:</span>
          {activeBookSet ? (
            <Badge variant={activeBookSet.isOfficial ? 'success' : 'secondary'} appearance="light" size="sm">
              {activeBookSet.name}
            </Badge>
          ) : (
            <Skeleton className="h-5 w-24" />
          )}
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          دورهٔ مالی جدید
        </Button>
      </div>

      <FiscalYearList onCreateClick={() => setIsCreateOpen(true)} />

      <FiscalYearFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </div>
  )
}
