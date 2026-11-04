'use client'

// تب «در انتظار تأیید» پنل مدیر (SHAREHOLDER_REGISTER.md §۶)
import { useState } from 'react'
import { ImageDown, Loader2 } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { toJalaliDateTime } from '@atlas/persian-date'
import { Card, CardTable } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { Label } from '@atlas/ui'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from '@atlas/ui'
import { UserAvatar } from '@/components/ui/user-avatar'
import { IdentityBadge } from '@/app/dashboard/personnel/_components/identity-badge'
import { formatNumber } from '@/lib/utils/format'
import { apiFetch } from '@/lib/api-fetch'
import { useTranslation } from '@/hooks/useTranslation'

interface PendingPurchase {
  id: string
  personnelId: string
  firstName: string
  lastName: string
  personnelCode: string | null
  nationalCode: string | null
  mobile: string | null
  identityStatus: 'VERIFIED' | 'UNVERIFIED' | 'NEEDS_REVIEW'
  rosterStatus: string
  attendanceStatus: string
  workPlace: string | null
  idIssuePlace: string | null
  idBookletNumber: string | null
  fatherName: string | null
  idBookletImageUrl: string | null
  nationalCardImageUrl: string | null
  quantity: number
  totalAmount: string
  refNumber: string | null
  trackId: string | null
  createdAt: string
}

function usePendingApprovals() {
  return useQuery<{ success: boolean; data: { items: PendingPurchase[] } }>({
    queryKey: ['shares', 'purchases', 'AWAITING_APPROVAL'],
    queryFn: () => apiFetch('/api/shares/purchases?status=AWAITING_APPROVAL'),
  })
}

function ReviewDialog({ purchase, onClose }: { purchase: PendingPurchase; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  const rosterStatusLabels: Record<string, string> = {
    NOT_LISTED: t('shares.pending.rosterStatusValues.NOT_LISTED'),
    LISTED: t('shares.pending.rosterStatusValues.LISTED'),
    REMOVED: t('shares.pending.rosterStatusValues.REMOVED'),
  }
  const attendanceStatusLabels: Record<string, string> = {
    PRESENT: t('shares.pending.attendanceStatusValues.PRESENT'),
    ABSENT: t('shares.pending.attendanceStatusValues.ABSENT'),
    ON_MISSION: t('shares.pending.attendanceStatusValues.ON_MISSION'),
  }

  const approve = useMutation({
    mutationFn: () => apiFetch(`/api/shares/purchases/${purchase.id}/approve`, { method: 'POST' }),
    onSuccess: (res: any) => {
      toast.success(t('shares.pending.approveSuccess', { membershipNumber: res?.data?.membershipNumber ?? '' }))
      qc.invalidateQueries({ queryKey: ['shares'] })
      onClose()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const reject = useMutation({
    mutationFn: () =>
      apiFetch(`/api/shares/purchases/${purchase.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      toast.success(t('shares.pending.rejectSuccess'))
      qc.invalidateQueries({ queryKey: ['shares'] })
      onClose()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <AlertDialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <AlertDialogContent className="max-w-xl" data-testid="pending-approval-review-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('shares.pending.dialogTitle', { name: `${purchase.firstName} ${purchase.lastName}` })}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="text-start space-y-3 text-sm text-foreground">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div><span className="text-muted-foreground">{t('shares.pending.personnelCode')}: </span>{purchase.personnelCode ?? '—'}</div>
                <div dir="ltr" className="text-end"><span className="text-muted-foreground">{t('shares.pending.nationalCode')}: </span>{purchase.nationalCode ?? '—'}</div>
                <div><span className="text-muted-foreground">{t('shares.pending.identityStatus')}: </span><IdentityBadge status={purchase.identityStatus} /></div>
                <div><span className="text-muted-foreground">{t('shares.pending.fatherName')}: </span>{purchase.fatherName ?? '—'}</div>
                <div><span className="text-muted-foreground">{t('shares.pending.rosterStatus')}: </span>{rosterStatusLabels[purchase.rosterStatus] ?? purchase.rosterStatus}</div>
                <div><span className="text-muted-foreground">{t('shares.pending.attendanceStatus')}: </span>{attendanceStatusLabels[purchase.attendanceStatus] ?? purchase.attendanceStatus}</div>
                <div><span className="text-muted-foreground">{t('shares.pending.workPlace')}: </span>{purchase.workPlace ?? '—'}</div>
                <div><span className="text-muted-foreground">{t('shares.pending.idIssuePlace')}: </span>{purchase.idIssuePlace ?? '—'}</div>
                <div><span className="text-muted-foreground">{t('shares.pending.quantity')}: </span>{purchase.quantity.toLocaleString('fa-IR')}</div>
                <div dir="ltr" className="text-end"><span className="text-muted-foreground">{t('shares.pending.amount')}: </span>{formatNumber(Number(purchase.totalAmount))} ریال</div>
                <div dir="ltr" className="text-end"><span className="text-muted-foreground">{t('shares.pending.zibalRef')}: </span>{purchase.refNumber ?? purchase.trackId ?? '—'}</div>
                <div><span className="text-muted-foreground">{t('shares.pending.paidAt')}: </span>{toJalaliDateTime(purchase.createdAt)}</div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {purchase.idBookletImageUrl && (
                  <a href={purchase.idBookletImageUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                    {t('shares.pending.idBookletImage')}
                  </a>
                )}
                {purchase.nationalCardImageUrl && (
                  <a href={purchase.nationalCardImageUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                    {t('shares.pending.nationalCardImage')}
                  </a>
                )}
              </div>

              {rejecting && (
                <div className="space-y-1.5 pt-2">
                  <Label htmlFor="reject-reason" variant="primary">{t('shares.pending.rejectReasonLabel')}</Label>
                  <Textarea
                    id="reject-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    data-testid="reject-reason-input"
                  />
                </div>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onClose}>{t('common.buttons.cancel')}</Button>
          {!rejecting ? (
            <>
              <Button
                variant="destructive"
                onClick={() => setRejecting(true)}
                data-testid="reject-purchase-button"
              >
                {t('shares.pending.rejectButton')}
              </Button>
              <Button
                variant="primary"
                disabled={approve.isPending}
                onClick={() => approve.mutate()}
                data-testid="approve-purchase-button"
              >
                {approve.isPending ? t('shares.pending.approving') : t('shares.pending.approveButton')}
              </Button>
            </>
          ) : (
            <Button
              variant="destructive"
              disabled={!reason.trim() || reject.isPending}
              onClick={() => reject.mutate()}
              data-testid="confirm-reject-button"
            >
              {reject.isPending ? t('shares.pending.rejecting') : t('shares.pending.confirmRejectButton')}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function PendingApprovalTable() {
  const { t } = useTranslation()
  const { data, isLoading } = usePendingApprovals()
  const [selected, setSelected] = useState<PendingPurchase | null>(null)
  // شناسه‌ی ردیفی که دانلودش در حال انجام است (null = هیچ‌کدام)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const items = data?.data?.items ?? []

  // تمام ردیف‌های این جدول AWAITING_APPROVAL هستند و از طریق زیبال پرداخت شده‌اند
  // (تخصیص دستی و سود سهام مستقیم PAID می‌شوند — Security rule: PACK.md §"Security rule")
  async function downloadReceipt(p: PendingPurchase) {
    if (downloadingId) return
    setDownloadingId(p.id)
    try {
      const res = await fetch(`/api/shares/purchases/${p.id}/receipt`)
      if (!res.ok) {
        toast.error('فیش این تراکنش در دسترس نیست')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `فیش-پرداختی-${p.id}.png`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('فیش این تراکنش در دسترس نیست')
    } finally {
      setDownloadingId(null)
    }
  }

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
        <EmptyState title={t('shares.pending.emptyTitle')} description={t('shares.pending.emptyDescription')} illustration="1" />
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
                <TableHead>{t('shares.pending.columnName')}</TableHead>
                <TableHead>{t('shares.pending.columnIdentity')}</TableHead>
                <TableHead>{t('shares.pending.columnQuantity')}</TableHead>
                <TableHead>{t('shares.pending.columnAmount')}</TableHead>
                <TableHead>{t('shares.pending.columnDate')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((p) => (
                <TableRow key={p.id} data-testid="pending-approval-row">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserAvatar name={`${p.firstName} ${p.lastName}`} size="sm" />
                      <div className="space-y-px">
                        <span className="block text-sm font-medium">{p.firstName} {p.lastName}</span>
                        <div className="text-xs text-muted-foreground">{p.personnelCode ?? '—'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><IdentityBadge status={p.identityStatus} /></TableCell>
                  <TableCell className="font-mono text-sm">{p.quantity.toLocaleString('fa-IR')}</TableCell>
                  <TableCell className="font-mono text-sm" dir="ltr">{formatNumber(Number(p.totalAmount))}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{toJalaliDateTime(p.createdAt)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => setSelected(p)} data-testid="review-purchase-button">
                        {t('shares.pending.reviewButton')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!!downloadingId}
                        onClick={() => downloadReceipt(p)}
                        aria-label="دانلود فیش پرداختی"
                        title="دانلود فیش پرداختی"
                        className="size-8 p-0"
                        data-testid="download-receipt-button"
                      >
                        {downloadingId === p.id
                          ? <Loader2 className="size-4 animate-spin" />
                          : <ImageDown className="size-4" />
                        }
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardTable>
      </Card>

      {selected && <ReviewDialog purchase={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
