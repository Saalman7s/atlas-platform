'use client'

// Source: apps/etebar/app/dashboard/suppliers/_components/suppliers-filters.tsx (41 lines,
// `ListToolbar` from `@atlas/ui`) + apps/barname/app/dashboard/reports/_components/report-filters.tsx
// (JalaliDatePicker date-range pattern).
//
// `useUrlDebouncedSearch` / `useUrlFilterUpdater` imported from `@atlas/ui`
// (`packages/core/ui/hooks/use-url-filters.ts`, card ۱۸) — no local copy (rule ۰).
// A `_components/use-url-filters.ts` stub was not created because card ۱۸ already promoted these
// to `@atlas/ui`; `report-filters.tsx` (card ۱۲) already set this precedent for barname.
import { useSearchParams } from 'next/navigation'
import { ListToolbar, useUrlDebouncedSearch, useUrlFilterUpdater } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/persian-date'

const ACTION_OPTIONS = [
  { value: 'CREATE', label: 'ایجاد' },
  { value: 'UPDATE', label: 'ویرایش' },
  { value: 'DELETE', label: 'حذف' },
  { value: 'WAYBILL_ISSUED', label: 'صدور بارنامه' },
  { value: 'WAYBILL_DISPATCHED', label: 'ارسال بارنامه' },
  { value: 'WAYBILL_ARRIVED', label: 'رسیدن به شعبه' },
  { value: 'DELIVERY_REGISTERED', label: 'ثبت تحویل' },
  { value: 'DISCREPANCY_REPORTED', label: 'ثبت کسری/مفقودی' },
  { value: 'WAYBILL_IMPORTED', label: 'ورود از فایل' },
]

const ENTITY_OPTIONS = [
  { value: 'Waybill', label: 'بارنامه' },
  { value: 'User', label: 'کاربر' },
  { value: 'Branch', label: 'شعبه' },
  { value: 'City', label: 'شهر' },
  { value: 'Tariff', label: 'تعرفه' },
  { value: 'DispatchTrip', label: 'سفر اعزام' },
]

// card 19: offline filter — matches rows that contain the «(ثبت آفلاین» suffix in description
const OFFLINE_OPTIONS = [
  { value: 'offline', label: 'آفلاین' },
]

export function LogsFilters() {
  const searchParams = useSearchParams()
  const { search, setSearch } = useUrlDebouncedSearch()
  const update = useUrlFilterUpdater()

  const activeAction = searchParams.get('action')
  const activeEntity = searchParams.get('entity')
  const activeOffline = searchParams.get('offline')
  const from = searchParams.get('from') ?? ''
  const to = searchParams.get('to') ?? ''

  return (
    <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
      <ListToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="جستجو در توضیحات یا کاربر…"
        filters={[
          { key: 'action', label: 'نوع عملیات', options: ACTION_OPTIONS },
          { key: 'entity', label: 'موجودیت', options: ENTITY_OPTIONS },
          { key: 'offline', label: 'نوع ثبت', options: OFFLINE_OPTIONS },
        ]}
        activeFilters={{
          action: activeAction ? [activeAction] : [],
          entity: activeEntity ? [activeEntity] : [],
          offline: activeOffline ? [activeOffline] : [],
        }}
        onFilterChange={(key, values) => update(key, values[values.length - 1] ?? '')}
        extra={
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground">از تاریخ</span>
            <JalaliDatePicker
              value={from}
              onChange={(iso) => update('from', iso)}
              placeholder="ابتدای بازه"
              className="w-40"
              maxDate={to || undefined}
            />
            <span className="text-xs text-muted-foreground">تا</span>
            <JalaliDatePicker
              value={to}
              onChange={(iso) => update('to', iso)}
              placeholder="پایان بازه"
              className="w-40"
              minDate={from || undefined}
            />
          </div>
        }
      />
    </div>
  )
}
