'use client'

import { useSession } from 'next-auth/react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Card, CardContent } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

interface PeriodStatus {
  currentPeriod: { key: string; label: string }
  currentPeriodClosed: boolean
  needsResync: { id: string; periodKey: string; closedAt: string }[]
}

export function BillingPeriodBanner() {
  const { data: session } = useSession()
  const role = (session?.user as any)?.role ?? ''
  const isFullAccess = FULL_ACCESS_ROLES.includes(role)
  const qc = useQueryClient()

  const { data } = useQuery<{ success: boolean; data: PeriodStatus }>({
    queryKey: ['settlements', 'period-status'],
    queryFn: async () => {
      const res = await fetch('/api/settlements/close-period')
      if (!res.ok) throw new Error('خطا در دریافت وضعیت دوره')
      return res.json()
    },
  })

  const closePeriod = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/settlements/close-period', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در بستن دوره') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settlements', 'period-status'] })
      toast.success('دوره بسته شد — لیست را برای مالی ارسال کنید')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const markResynced = useMutation({
    mutationFn: async (periodKey: string) => {
      const res = await fetch('/api/settlements/close-period', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ periodKey }) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settlements', 'period-status'] })
      toast.success('علامت‌گذاری شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (!data?.data) return null
  const { currentPeriod, currentPeriodClosed, needsResync } = data.data

  return (
    <div className="space-y-3 mb-5">
      <Card className={currentPeriodClosed ? 'border-muted' : 'border-primary/30 bg-primary/5'}>
        <CardContent className="flex items-center justify-between flex-wrap gap-3 py-4">
          <div className="flex items-center flex-wrap gap-2 text-sm min-w-0">
            <KeenIcon icon="calendar" className="text-primary" />
            <span>دوره‌ی مالی جاری: <span className="font-medium">{currentPeriod.label}</span></span>
            <span className={currentPeriodClosed ? 'text-muted-foreground text-xs' : 'text-primary text-xs font-medium'}>
              {currentPeriodClosed ? '(بسته‌شده)' : '(باز)'}
            </span>
          </div>
          {isFullAccess && !currentPeriodClosed && (
            <Button size="sm" variant="primary" disabled={closePeriod.isPending} onClick={() => closePeriod.mutate()}>
              {closePeriod.isPending ? 'در حال ثبت...' : 'بستن دوره و ارسال لیست به مالی'}
            </Button>
          )}
        </CardContent>
      </Card>

      {needsResync.length > 0 && (
        <Card className="border-warning/40 bg-warning/5">
          <CardContent className="py-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-warning">
              <KeenIcon icon="information-2" />
              دوره‌هایی که بعد از بسته‌شدن فاکتور جدید گرفته‌اند — لیست جدید باید به مالی داده شود
            </div>
            {needsResync.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between text-sm rounded-md bg-background/60 px-3 py-2">
                <span>دوره با کلید {entry.periodKey}</span>
                {isFullAccess && (
                  <Button size="sm" variant="outline" disabled={markResynced.isPending} onClick={() => markResynced.mutate(entry.periodKey)}>
                    لیست جدید داده شد
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
