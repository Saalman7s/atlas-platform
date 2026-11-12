'use client'

// Source: apps/etebar/app/dashboard/logs/_components/logs-list.tsx
// (`Card`/`CardHeader`/`CardTable`/`CardFooter` + `Badge` + `EmptyState` shape and the
// `ACTION_LABELS` map). Adapted to server-component pattern: rows/total are props from
// the RSC parent, not fetched via react-query. Pagination pushes `?page=N` via URL.

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Activity } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  EmptyState,
} from '@atlas/ui'

const ACTION_LABELS: Record<
  string,
  { label: string; variant: 'primary' | 'secondary' | 'destructive' | 'outline' | 'warning' }
> = {
  CREATE:                 { label: 'ایجاد',               variant: 'primary' },
  UPDATE:                 { label: 'ویرایش',              variant: 'secondary' },
  DELETE:                 { label: 'حذف',                 variant: 'destructive' },
  WAYBILL_ISSUED:         { label: 'صدور بارنامه',        variant: 'primary' },
  WAYBILL_DISPATCHED:     { label: 'ارسال بارنامه',       variant: 'secondary' },
  WAYBILL_ARRIVED:        { label: 'رسیدن به شعبه',       variant: 'secondary' },
  DELIVERY_REGISTERED:    { label: 'ثبت تحویل',           variant: 'secondary' },
  DISCREPANCY_REPORTED:   { label: 'ثبت کسری/مفقودی',    variant: 'warning' },
  WAYBILL_IMPORTED:       { label: 'ورود از فایل',        variant: 'primary' },
}

// card 19: detect offline-replayed rows from the description suffix appended by activity-log.ts
function isOfflineRow(description: string | null): boolean {
  return description?.includes('(ثبت آفلاین') ?? false
}

export interface LogRow {
  id: string
  action: string
  entity: string
  entityId: string | null
  description: string | null
  userEmail: string
  createdAt: string   // already Jalali (`toJalaliDateTime`, rule 7)
}

interface LogsListProps {
  rows: LogRow[]
  total: number
  page: number
  pageSize: number
}

export function LogsList({ rows, total, page, pageSize }: LogsListProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const totalPages = Math.ceil(total / pageSize)

  function navigate(newPage: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(newPage))
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <Card>
      <CardHeader className="py-4 px-5">
        <span className="text-sm text-muted-foreground">مجموع: {total} رویداد</span>
      </CardHeader>
      <CardTable>
        <div className="divide-y divide-border">
          {rows.length === 0 ? (
            <div className="p-2">
              <EmptyState
                title="هنوز رویدادی ثبت نشده"
                description="فعالیت‌های کاربران در اینجا نمایش داده می‌شود"
                illustration="10"
              />
            </div>
          ) : (
            rows.map((log) => {
              const meta = ACTION_LABELS[log.action] ?? { label: log.action, variant: 'outline' as const }
              return (
                <div
                  key={log.id}
                  className="flex items-start gap-3 px-5 py-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="size-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                    <Activity className="size-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">
                      {log.description || `${log.action} — ${log.entity}${log.entityId ? ` #${log.entityId.slice(0, 8)}` : ''}`}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {log.userEmail} · {log.createdAt}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant={meta.variant} className="text-xs">
                      {meta.label}
                    </Badge>
                    {isOfflineRow(log.description) && (
                      <Badge variant="secondary" className="text-[10px] px-1 py-0">
                        آفلاین
                      </Badge>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </CardTable>
      {totalPages > 1 && (
        <CardFooter className="flex items-center justify-between py-4 px-5">
          <span className="text-sm text-muted-foreground">
            صفحه‌ی {page} از {totalPages}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => navigate(page - 1)}
            >
              قبلی
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages}
              onClick={() => navigate(page + 1)}
            >
              بعدی
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  )
}
