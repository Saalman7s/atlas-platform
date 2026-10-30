'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertDescription, AlertIcon } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { useTranslation } from '@/hooks/useTranslation'
import { formatNumber } from '@/lib/utils/format'
import type { PurchaseQuantityRule } from '@/lib/personnel/share-purchase-rules'

interface BuySharesDialogProps {
  /** فقط EXACT (خرید اجباری تا حداقل) یا RANGE (بازهٔ آزاد) — دیالوگ برای BLOCKED باز نمی‌شود */
  rule: Extract<PurchaseQuantityRule, { kind: 'EXACT' | 'RANGE' }>
  unitPrice: number
  issuanceFee: number
  onClose: () => void
}

export function BuySharesDialog({ rule, unitPrice, issuanceFee, onClose }: BuySharesDialogProps) {
  const qc = useQueryClient()
  const { t } = useTranslation()
  const [confirmed, setConfirmed] = useState(false)
  const profile = useQuery({
    queryKey: ['personnel-me-summary'],
    queryFn: async () => {
      const res = await fetch('/api/personnel/me')
      const result = await res.json()
      if (!res.ok || !result.success) throw new Error(result.error || t('shares.confirm.loadError'))
      return result.data as {
        firstName: string
        lastName: string
        fatherName: string | null
        nationalCode: string | null
        birthDate: string | null
        mobile: string | null
        address: string | null
      }
    },
  })
  const isRange = rule.kind === 'RANGE'
  const min = isRange ? rule.min : rule.quantity
  const max = isRange ? rule.max : rule.quantity
  const [quantity, setQuantity] = useState(max)

  const isValidQuantity = Number.isInteger(quantity) && quantity >= min && quantity <= max

  const purchase = useMutation({
    mutationFn: async () => {
      // تأیید خود عضو همان لحظه — ایده‌پوتنت، حتی اگر پیش‌تر تأیید شده باشد
      const confirmRes = await fetch('/api/shares/confirm-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accepted: true }),
      })
      const confirmResult = await confirmRes.json().catch(() => null)
      if (!confirmRes.ok || !confirmResult?.success) {
        throw new Error(confirmResult?.message || t('shares.confirm.submitError'))
      }
      const res = await fetch('/api/shares/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      })
      const result = await res.json()
      if (!res.ok || !result.success) throw new Error(result.error || 'خطا در ثبت خرید')
      return result.data as { paymentUrl: string }
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['my-shares'] })
      window.location.href = data.paymentUrl
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>خرید سهم تعاونی</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-2" data-testid="profile-confirm-summary">
            <p className="text-sm font-medium">{t('shares.confirm.summaryTitle')}</p>
            <p className="text-xs text-muted-foreground">{t('shares.confirm.summaryHint')}</p>
            {profile.isLoading && <p className="text-sm text-muted-foreground">{t('shares.confirm.loading')}</p>}
            {profile.isError && <p className="text-sm text-muted-foreground">{t('shares.confirm.loadError')}</p>}
            {profile.data && (
              <dl className="rounded-lg border border-dashed border-input px-4 py-3 space-y-1.5 text-sm">
                {([
                  ['fullName', `${profile.data.firstName} ${profile.data.lastName}`],
                  ['fatherName', profile.data.fatherName],
                  ['nationalCode', profile.data.nationalCode],
                  ['birthDate', profile.data.birthDate ? toJalali(profile.data.birthDate) : null],
                  ['mobile', profile.data.mobile],
                  ['address', profile.data.address],
                ] as const).map(([key, value]) => (
                  <div key={key} className="flex items-start justify-between gap-3">
                    <dt className="text-muted-foreground shrink-0">{t(`shares.confirm.${key}`)}</dt>
                    <dd className="text-end">{value || '—'}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Alert variant="warning" data-testid="profile-confirm-warning">
              <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
              <AlertDescription>{t('shares.confirm.warning')}</AlertDescription>
            </Alert>
            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={confirmed}
                onCheckedChange={(v) => setConfirmed(v === true)}
                className="mt-0.5"
                data-testid="profile-confirm-checkbox"
              />
              <span>{t('shares.confirm.checkbox')}</span>
            </label>
          </div>
          <div className="space-y-1.5">
            <Label>تعداد سهم برای خرید</Label>
            <Input
              type="number"
              value={quantity}
              dir="ltr"
              disabled={!isRange}
              readOnly={!isRange}
              min={min}
              max={max}
              onChange={isRange ? (e) => setQuantity(Number(e.target.value)) : undefined}
            />
            <p className="text-xs text-muted-foreground">
              {isRange
                ? `می‌توانید بین ${min} تا ${max} سهم بخرید (هر سهم ${formatNumber(unitPrice)} ریال)`
                : `طبق تصمیم هیئت‌مدیره، این خرید باید دقیقاً ${quantity} سهم باشد (هر سهم ${formatNumber(unitPrice)} ریال)`}
            </p>
          </div>
          <div className="rounded-lg border border-dashed border-input px-4 py-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">مبلغ سهام</span>
              <span dir="ltr">{formatNumber((isValidQuantity ? quantity : 0) * unitPrice)} ریال</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">کارمزد صدور سهام</span>
              <span dir="ltr">{formatNumber(issuanceFee)} ریال</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-dashed border-input">
              <span className="font-medium">مبلغ قابل پرداخت</span>
              <span className="font-semibold" dir="ltr">
                {formatNumber((isValidQuantity ? quantity : 0) * unitPrice + issuanceFee)} ریال
              </span>
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button
            variant="primary"
            disabled={!isValidQuantity || !confirmed || !profile.data || purchase.isPending}
            onClick={() => purchase.mutate()}
          >
            {purchase.isPending ? 'در حال انتقال به درگاه...' : 'پرداخت و خرید'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
