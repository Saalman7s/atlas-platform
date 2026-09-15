'use client'

// تب «بازگشت وجه» پنل مدیر (SHAREHOLDER_REGISTER.md §۶) — خریدهای REJECTED
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { toJalaliDateTime } from '@atlas/persian-date'
import { Card, CardTable } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { UserAvatar } from '@/components/ui/user-avatar'
import { formatNumber } from '@/lib/utils/format'
import { apiFetch } from '@/lib/api-fetch'
import { useTranslation } from '@/hooks/useTranslation'

interface RejectedPurchase {
  id: string
  firstName: string
  lastName: string
  personnelCode: string | null
  nationalCode: string | null
  quantity: number
  totalAmount: string
  rejectReason: string | null
  reviewedAt: string | null
}

function useRejectedPurchases() {
  return useQuery<{ success: boolean; data: { items: RejectedPurchase[] } }>({
    queryKey: ['shares', 'purchases', 'REJECTED'],
    queryFn: () => apiFetch('/api/shares/purchases?status=REJECTED'),
  })
}

function RefundDialog({ purchase, onClose }: { purchase: RejectedPurchase; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [refundReference, setRefundReference] = useState('')

  const refund = useMutation({
    mutationFn: () =>
      apiFetch(`/api/shares/purchases/${purchase.id}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refundReference }),
      }),
    onSuccess: () => {
      toast.success(t('shares.refund.success'))
      qc.invalidateQueries({ queryKey: ['shares'] })
      onClose()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent data-testid="refund-dialog">
        <DialogHeader>
          <DialogTitle>{t('shares.refund.dialogTitle', { name: `${purchase.firstName} ${purchase.lastName}` })}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <p className="text-sm text-muted-foreground">{t('shares.refund.rejectReasonLabel')}: {purchase.rejectReason ?? '—'}</p>
          <div className="space-y-1.5">
            <Label htmlFor="refundReference" variant="primary">{t('shares.refund.referenceLabel')}</Label>
            <Input
              id="refundReference"
              value={refundReference}
              onChange={(e) => setRefundReference(e.target.value)}
              dir="ltr"
              className="text-left"
              data-testid="refund-reference-input"
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('common.buttons.cancel')}</Button>
          <Button
            variant="primary"
            disabled={!refundReference.trim() || refund.isPending}
            onClick={() => refund.mutate()}
            data-testid="confirm-refund-button"
          >
            {refund.isPending ? t('shares.refund.confirming') : t('shares.refund.confirmButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function RefundTable() {
  const { t } = useTranslation()
  const { data, isLoading } = useRejectedPurchases()
  const [selected, setSelected] = useState<RejectedPurchase | null>(null)
  const items = data?.data?.items ?? []

  if (isLoading) {
    return (
      <Card className="space-y-3 p-5">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </Card>
    )
  }

  if (items.length === 0) {
    return (
      <Card>
        <EmptyState title={t('shares.refund.emptyTitle')} description={t('shares.refund.emptyDescription')} illustration="1" />
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardTable>
          <Table>
            <TableHeader>
              <TableRow className="bg-accent/60">
                <TableHead>{t('shares.refund.columnName')}</TableHead>
                <TableHead>{t('shares.refund.columnAmount')}</TableHead>
                <TableHead>{t('shares.refund.columnReason')}</TableHead>
                <TableHead>{t('shares.refund.columnDate')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((p) => (
                <TableRow key={p.id} data-testid="refund-row">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserAvatar name={`${p.firstName} ${p.lastName}`} size="sm" />
                      <div className="space-y-px">
                        <span className="block text-sm font-medium">{p.firstName} {p.lastName}</span>
                        <div className="text-xs text-muted-foreground">{p.personnelCode ?? '—'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm" dir="ltr">{formatNumber(Number(p.totalAmount))}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-64 truncate">{p.rejectReason ?? '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{p.reviewedAt ? toJalaliDateTime(p.reviewedAt) : '—'}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setSelected(p)} data-testid="open-refund-dialog">
                      {t('shares.refund.openDialogButton')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardTable>
      </Card>

      {selected && <RefundDialog purchase={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
