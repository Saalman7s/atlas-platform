// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-admin/dashboard/components/sales-activity.tsx
//         (نگاشت فاز ۱۶ برای صفحهٔ شیفت‌ها) + آناتومی کارت Metronic:
//         Card > CardHeader/CardHeading/CardTitle + CardTable | CardContent
'use client'

import { Fragment, useState } from 'react'
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardTable,
  CardTitle,
  EmptyState,
  KeenIcon,
} from '@atlas/ui'
import { useShifts } from '../hooks/use-shifts'
import { ShiftReport } from './shift-report'
import { useMoney } from '@/hooks/use-money'
import type { ShiftRow } from '../types'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' })
}

export function ShiftList() {
  const { formatMoney: fmt } = useMoney()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { data, isLoading } = useShifts()

  if (isLoading) return <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>

  const items: ShiftRow[] = data?.data?.items ?? []
  if (items.length === 0) {
    return (
      <EmptyState
        title="هیچ شیفتی ثبت نشده"
        description="شیفت با اولین فاکتور هر روز خودکار باز می‌شود"
        illustration="1"
      />
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>شیفت‌ها</CardTitle>
          <Badge variant="secondary" appearance="light" size="sm">{items.length}</Badge>
        </CardHeading>
      </CardHeader>

      {/* دسکتاپ: جدول */}
      <CardTable className="hidden md:grid overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-muted-foreground text-start">
              <th className="py-2 pe-3 font-normal text-start">اپراتور</th>
              <th className="py-2 pe-3 font-normal text-start">باز شده</th>
              <th className="py-2 pe-3 font-normal text-start">بسته شده</th>
              <th className="py-2 pe-3 font-normal text-start">وضعیت</th>
              <th className="py-2 pe-3 font-normal text-end">موجودی اولیه</th>
              <th className="py-2 font-normal text-end">مغایرت</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              // ⚠️ کلید باید روی خودِ عنصر map باشد، نه روی <tr> داخلش. قبلاً یک <> بدون
              // کلید بیرونی بود و React در هر رندر این جدول اخطار «unique key» می‌داد.
              <Fragment key={s.id}>
                <tr
                  className="border-b hover:bg-accent/50 cursor-pointer"
                  onClick={() => setSelectedId(selectedId === s.id ? null : s.id)}
                >
                  <td className="py-2 pe-3">{s.openedBy?.name ?? '—'}</td>
                  <td className="py-2 pe-3 font-mono text-xs">{formatDateTime(s.openedAt)}</td>
                  <td className="py-2 pe-3 font-mono text-xs">{s.closedAt ? formatDateTime(s.closedAt) : '—'}</td>
                  <td className="py-2 pe-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                      s.status === 'OPEN' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
                    }`}>
                      {s.status === 'OPEN' ? 'باز' : 'بسته'}
                    </span>
                  </td>
                  <td className="py-2 pe-3 text-end font-mono">{fmt(s.openingCash)}</td>
                  <td className={`py-2 text-end font-mono ${s.difference && s.difference !== 0 ? 'text-destructive' : ''}`}>
                    {s.difference != null ? fmt(s.difference) : '—'}
                  </td>
                </tr>
                {selectedId === s.id && (
                  <tr>
                    <td colSpan={6} className="pb-3 pt-1 px-0">
                      <ShiftReport shiftId={s.id} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </CardTable>

      {/* موبایل: کارت */}
      <CardContent className="md:hidden space-y-2">
        {items.map((s) => (
          <Card
            key={s.id}
            className="p-3 cursor-pointer"
            onClick={() => setSelectedId(selectedId === s.id ? null : s.id)}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-medium text-sm">{s.openedBy?.name ?? '—'}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                s.status === 'OPEN' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
              }`}>
                {s.status === 'OPEN' ? 'باز' : 'بسته'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{formatDateTime(s.openedAt)}</p>
            {s.difference != null && s.difference !== 0 && (
              <p className="text-xs text-destructive mt-1">
                <KeenIcon icon="warning" className="size-3 me-1 inline" />
                مغایرت: {fmt(s.difference)}
              </p>
            )}
            {selectedId === s.id && (
              <div className="mt-2">
                <ShiftReport shiftId={s.id} />
              </div>
            )}
          </Card>
        ))}
      </CardContent>
    </Card>
  )
}
