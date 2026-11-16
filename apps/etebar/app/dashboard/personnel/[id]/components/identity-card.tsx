'use client'

// کارت «احراز هویت» جزئیات پرسنل — پنل مدیر (IDENTITY_VERIFICATION.md §۷.۷)
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { useTranslation } from '@/hooks/useTranslation'
import { useTenantName } from '@/hooks/use-tenant-name'
import { IdentityBadge } from '../../_components/identity-badge'
import type { IdentitySnapshotPersonnel, IdentityStatus } from '@/lib/identity/status'

interface IdentityCheckRow {
  id: string
  type: 'MOBILE_OWNERSHIP' | 'NATIONAL_IDENTITY'
  context: string
  outcome: string
  registryFirstName: string | null
  registryLastName: string | null
  providerRequestId: string | null
  createdAt: string
  /** نتیجهٔ MATCHED قبلی با همین ورودی دوباره استفاده شد — provider فراخوانی نشد («اصلاحات بعد از بازبینی فاز ۴») */
  reusedFromId: string | null
}

interface Props {
  personnel: IdentitySnapshotPersonnel & {
    id: string
    firstName: string
    lastName: string
    identityReviewStatus: 'NONE' | 'NEEDS_REVIEW' | 'RESOLVED'
    // محاسبه‌شده روی سرور (`GET /api/personnel/[id]`) — عمداً این‌جا از `getIdentityStatus(p)`
    // دوباره محاسبه نمی‌شود: بعد از JSON، `birthDate` رشته می‌شود و `toJalaliBirthDate` آن را
    // جلالی نمی‌کند (فرض می‌کند از قبل جلالی است)، پس `isIdentityCurrent` همیشه false می‌داد و
    // این کارت بعد از «استعلام مجدد»/«اعمال نام» موفق هم «تأییدنشده» نشان می‌داد.
    identityStatus: IdentityStatus
    // نام خام ثبت احوال (بدون نرمال‌سازی، مثلاً «سيدعباس») — firstName/lastName بعد از احراز
    // نسخهٔ نرمال‌شدهٔ همین‌هاست («اصلاحات بعد از بازبینی فاز ۴»)
    registryFirstName: string | null
    registryLastName: string | null
    registryFatherName: string | null
    identityChecks: IdentityCheckRow[]
  }
}

export function IdentityCard({ personnel: p }: Props) {
  const { t } = useTranslation()
  const org = useTenantName()
  const qc = useQueryClient()
  const [showReject, setShowReject] = useState(false)
  const [note, setNote] = useState('')

  const status = p.identityStatus
  const lastIdentityMatch = p.identityChecks.find((c) => c.type === 'NATIONAL_IDENTITY' && c.outcome === 'MATCHED')
  // ترجیح ستون‌های دائمی رکورد بر تاریخچهٔ چک‌ها — همیشه در دسترس‌اند، حتی اگر ردیف چک با گذر زمان نمایش داده نشود
  const registryFirstName = p.registryFirstName ?? lastIdentityMatch?.registryFirstName ?? null
  const registryLastName = p.registryLastName ?? lastIdentityMatch?.registryLastName ?? null

  function invalidate() {
    qc.invalidateQueries({ queryKey: ['personnel', p.id] })
  }

  const reVerify = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/personnel/${p.id}/identity/verify`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.message || data.error || t('identity.outcomes.GENERIC'))
      return data
    },
    onSuccess: () => { toast.success(t('identity.card.verifySuccess')); invalidate() },
    onError: (e: Error) => toast.error(e.message),
  })

  const acceptRegistry = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/personnel/${p.id}/identity/accept-registry`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.message || data.error || t('identity.outcomes.GENERIC'))
      return data
    },
    onSuccess: () => { toast.success(t('identity.card.acceptRegistrySuccess')); invalidate() },
    onError: (e: Error) => toast.error(e.message),
  })

  const rejectNote = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/personnel/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identityReviewStatus: 'RESOLVED', identityReviewNote: note }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || t('identity.outcomes.GENERIC'))
      return data
    },
    onSuccess: () => { toast.success(t('identity.card.rejectSuccess')); setShowReject(false); setNote(''); invalidate() },
    onError: (e: Error) => toast.error(e.message),
  })

  const canReVerify = status !== 'VERIFIED'

  return (
    <Card data-testid="identity-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{t('identity.card.title')}</CardTitle>
          <IdentityBadge status={status} size="md" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableBody>
            <TableRow>
              <TableCell className="text-muted-foreground">{t('identity.card.identityLabel')}</TableCell>
              <TableCell className="text-end" dir="ltr">
                {p.identityVerifiedAt ? toJalaliDateTime(p.identityVerifiedAt) : t('identity.card.notVerified')}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="text-muted-foreground">{t('identity.card.mobileLabel')}</TableCell>
              <TableCell className="text-end" dir="ltr">
                {p.mobileVerifiedAt ? toJalaliDateTime(p.mobileVerifiedAt) : t('identity.card.notVerified')}
              </TableCell>
            </TableRow>
            {registryFirstName && registryLastName && (
              <TableRow>
                <TableCell className="text-muted-foreground">{t('identity.card.registryNameLabel')}</TableCell>
                <TableCell className="text-end" data-testid="identity-registry-name">
                  {registryFirstName} {registryLastName}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {status === 'NEEDS_REVIEW' && (
          <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 space-y-3" data-testid="identity-needs-review-panel">
            <p className="text-sm text-warning">{t('identity.card.needsReviewNote', { org })}</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground text-xs mb-1">{t('identity.card.compareRecordName')}</p>
                <p>{p.firstName} {p.lastName}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs mb-1">{t('identity.card.compareRegistryName')}</p>
                <p>{registryFirstName && registryLastName ? `${registryFirstName} ${registryLastName}` : '—'}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="primary"
                disabled={!registryFirstName || acceptRegistry.isPending}
                onClick={() => acceptRegistry.mutate()}
                data-testid="identity-accept-registry"
              >
                {t('identity.card.acceptRegistryName')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowReject(true)} data-testid="identity-reject-note">
                {t('identity.card.rejectAndNote')}
              </Button>
            </div>
          </div>
        )}

        <Button
          size="sm"
          variant="outline"
          disabled={!canReVerify || reVerify.isPending}
          title={!canReVerify ? t('identity.card.alreadyVerifiedTooltip') : undefined}
          onClick={() => reVerify.mutate()}
          data-testid="identity-reverify-button"
        >
          {reVerify.isPending ? t('identity.card.verifying') : t('identity.card.reVerifyButton')}
        </Button>

        <div>
          <p className="text-sm font-medium mb-2">{t('identity.card.checksTableTitle')}</p>
          {p.identityChecks.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('identity.card.checksEmpty')}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table data-testid="identity-checks-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('identity.card.checksTable.type')}</TableHead>
                    <TableHead>{t('identity.card.checksTable.outcome')}</TableHead>
                    <TableHead>{t('identity.card.checksTable.context')}</TableHead>
                    <TableHead>{t('identity.card.checksTable.date')}</TableHead>
                    <TableHead>{t('identity.card.checksTable.requestId')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {p.identityChecks.map((c) => (
                    <TableRow key={c.id} data-testid="identity-check-row" data-reused={!!c.reusedFromId}>
                      <TableCell>{t(`identity.card.checkType.${c.type}`)}</TableCell>
                      <TableCell>{t(`identity.card.checkOutcome.${c.outcome}`)}</TableCell>
                      <TableCell>{t(`identity.card.checkContext.${c.context}`)}</TableCell>
                      <TableCell dir="ltr">{toJalaliDateTime(c.createdAt)}</TableCell>
                      <TableCell dir="ltr" className="text-xs text-muted-foreground max-w-[12rem]">
                        {c.reusedFromId ? (
                          <span className="text-primary" dir="rtl">{t('identity.card.reusedLabel')}</span>
                        ) : c.providerRequestId ? (
                          /* break-all prevents a UUID/token from stretching the table column;
                             title keeps the full value accessible on hover */
                          <span className="break-all" title={c.providerRequestId}>{c.providerRequestId}</span>
                        ) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </CardContent>

      {showReject && (
        <Dialog open onOpenChange={(v) => { if (!v) setShowReject(false) }}>
          <DialogContent data-testid="identity-reject-dialog">
            <DialogHeader>
              <DialogTitle>{t('identity.card.rejectDialogTitle')}</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} placeholder={t('identity.card.rejectNotePlaceholder')} data-testid="identity-reject-note-input" />
            </DialogBody>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowReject(false)}>انصراف</Button>
              <Button variant="primary" disabled={!note.trim() || rejectNote.isPending} onClick={() => rejectNote.mutate()} data-testid="identity-reject-submit">
                {t('common.buttons.save')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  )
}
