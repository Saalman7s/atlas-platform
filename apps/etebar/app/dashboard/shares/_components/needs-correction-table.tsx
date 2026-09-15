'use client'

// تب «نیازمند اصلاح» پنل مدیر (SHAREHOLDER_REGISTER.md §۵.۲/۶)
import Link from 'next/link'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Card, CardTable } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { UserAvatar } from '@/components/ui/user-avatar'
import { apiFetch } from '@/lib/api-fetch'
import { useTranslation } from '@/hooks/useTranslation'

interface Problem { code: string; message: string; action: string }
interface NeedsCorrectionItem {
  personnelId: string
  firstName: string
  lastName: string
  personnelCode: string | null
  nationalCode: string | null
  mobile: string | null
  problems: Problem[]
}

function useNeedsCorrection() {
  return useQuery<{ success: boolean; data: { items: NeedsCorrectionItem[]; smsReminderAvailable: boolean } }>({
    queryKey: ['shares', 'needs-correction'],
    queryFn: () => apiFetch('/api/shares/needs-correction'),
  })
}

function RequeryButton({ personnelId }: { personnelId: string }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const requery = useMutation({
    mutationFn: () => apiFetch(`/api/personnel/${personnelId}/identity/verify`, { method: 'POST' }),
    onSuccess: (res: any) => {
      if (res?.warning === 'MOBILE_NOT_OWNED') {
        toast.warning(res.message ?? t('identity.outcomes.MOBILE_NOT_OWNED'))
      } else {
        toast.success(t('shares.needsCorrection.requerySuccess'))
      }
      qc.invalidateQueries({ queryKey: ['shares', 'needs-correction'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
  return (
    <Button variant="outline" size="sm" disabled={requery.isPending} onClick={() => requery.mutate()} data-testid="requery-identity-button">
      {requery.isPending ? t('shares.needsCorrection.requerying') : t('shares.needsCorrection.requeryButton')}
    </Button>
  )
}

function RemindSmsButton({ personnelId, available }: { personnelId: string; available: boolean }) {
  const { t } = useTranslation()
  const remind = useMutation({
    mutationFn: () => apiFetch(`/api/personnel/${personnelId}/identity/remind-sms`, { method: 'POST' }),
    onSuccess: () => toast.success(t('shares.needsCorrection.remindSmsSuccess')),
    onError: (e: Error) => toast.error(e.message),
  })
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={!available || remind.isPending}
      onClick={() => remind.mutate()}
      title={available ? undefined : t('shares.needsCorrection.remindSmsUnavailable')}
      data-testid="remind-sms-button"
    >
      {remind.isPending ? t('shares.needsCorrection.remindSmsSending') : t('shares.needsCorrection.remindSmsButton')}
    </Button>
  )
}

export function NeedsCorrectionTable() {
  const { t } = useTranslation()
  const { data, isLoading } = useNeedsCorrection()
  const items = data?.data?.items ?? []
  const smsReminderAvailable = data?.data?.smsReminderAvailable ?? false

  if (isLoading) {
    return (
      <Card className="space-y-3 p-5">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </Card>
    )
  }

  if (items.length === 0) {
    return (
      <Card>
        <EmptyState title={t('shares.needsCorrection.emptyTitle')} description={t('shares.needsCorrection.emptyDescription')} illustration="1" />
      </Card>
    )
  }

  return (
    <Card>
      <CardTable>
        <Table>
          <TableHeader>
            <TableRow className="bg-accent/60">
              <TableHead>{t('shares.needsCorrection.columnName')}</TableHead>
              <TableHead>{t('shares.needsCorrection.columnProblems')}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.personnelId} data-testid="needs-correction-row">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <UserAvatar name={`${item.firstName} ${item.lastName}`} size="sm" />
                    <div className="space-y-px">
                      <span className="block text-sm font-medium">{item.firstName} {item.lastName}</span>
                      <div className="text-xs text-muted-foreground">{item.personnelCode ?? '—'}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1.5">
                    {item.problems.map((p) => (
                      <div key={p.code} className="flex items-center gap-2">
                        <Badge size="sm" variant="warning" appearance="light">{p.code}</Badge>
                        <span className="text-xs text-muted-foreground">{p.message}</span>
                      </div>
                    ))}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    <Link href={`/dashboard/personnel/${item.personnelId}/edit`}>
                      <Button variant="outline" size="sm">{t('shares.needsCorrection.editRecordButton')}</Button>
                    </Link>
                    <RequeryButton personnelId={item.personnelId} />
                    <RemindSmsButton personnelId={item.personnelId} available={smsReminderAvailable} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardTable>
    </Card>
  )
}
