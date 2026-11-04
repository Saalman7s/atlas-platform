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

interface MemberSummary {
  firstName: string
  lastName: string
  fatherName: string | null
  nationalCode: string | null
  birthDate: string | null
  mobile: string | null
  idIssuePlace: string | null
  workPlace: string | null
  address: string | null
  province?: string | null
  city?: string | null
  postalCode: string | null
}

export function BuySharesDialog({ rule, unitPrice, issuanceFee, onClose }: BuySharesDialogProps) {
  const qc = useQueryClient()
  const { t } = useTranslation()
  const [accepted, setAccepted] = useState(false)

  // مرحلهٔ تأیید عضو (my-shares-v2 PACK §۱.۷): خلاصهٔ اطلاعات از همان منبع دروازهٔ سرور
  const memberQuery = useQuery({
    queryKey: ['my-shares', 'confirm-summary'],
    queryFn: async () => {
      const res = await fetch('/api/personnel/me')
      const result = await res.json()
      if (!res.ok || !result.success) throw new Error(result.error || t('shares.confirm.loadError'))
      return result.data as MemberSummary
    },
    staleTime: 0,
  })
  const member = memberQuery.data
  const isRange = rule.kind === 'RANGE'
  const min = isRange ? rule.min : rule.quantity
  const max = isRange ? rule.max : rule.quantity
  const [quantity, setQuantity] = useState(max)

  const isValidQuantity = Number.isInteger(quantity) && quantity >= min && quantity <= max

  const purchase = useMutation({
    mutationFn: async () => {
      // اول تأیید صریح عضو (ایده‌پوتنت — حتی اگر قبلاً تأیید کرده)، بعد خرید
      const confirmRes = await fetch('/api/shares/confirm-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accepted: true }),
      })
      const confirmResult = await confirmRes.json().catch(() => null)
      if (!confirmRes.ok || !confirmResult?.success) {
        throw new Error(confirmResult?.message || confirmResult?.error || t('shares.confirm.confirmError'))
      }
      const res = await fetch('/api/shares/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      })
      const result = await res.json()
      if (!res.ok || !result.success) throw new Error(result.message || result.error || 'خطا در ثبت خرید')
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
          <div className="rounded-lg border border-dashed border-input px-4 py-3 space-y-2 text-sm" data-testid="profile-confirm-summary">
            <p className="font-medium">{t('shares.confirm.title')}</p>
            <p className="text-xs text-muted-foreground">{t('shares.confirm.intro')}</p>
            {memberQuery.isLoading && <p className="text-muted-foreground">{t('shares.confirm.loading')}</p>}
            {memberQuery.isError && <p className="text-destructive">{t('shares.confirm.loadError')}</p>}
            {member && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                {[
                  ['name', `${member.firstName} ${member.lastName}`],
                  ['fatherName', member.fatherName],
                  ['nationalCode', member.nationalCode],
                  ['birthDate', member.birthDate ? toJalali(member.birthDate) : null],
                  ['mobile', member.mobile],
                  ['idIssuePlace', member.idIssuePlace],
                  ['workPlace', member.workPlace],
                  ['postalCode', member.postalCode],
                  ['address', [member.province, member.city, member.address].filter(Boolean).join('، ')],
                ].map(([key, value]) => (
                  <div key={key} className={key === 'address' ? 'sm:col-span-2' : undefined}>
                    <dt className="text-xs text-muted-foreground">{t(`shares.confirm.fields.${key}`)}</dt>
                    <dd dir={key === 'name' || key === 'address' || key === 'fatherName' || key === 'idIssuePlace' || key === 'workPlace' ? undefined : 'ltr'} className="break-words">{value || '—'}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Alert variant="warning">
              <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
              <AlertDescription>{t('shares.confirm.warning')}</AlertDescription>
            </Alert>
            <label className="flex items-start gap-2 cursor-pointer">
              <Checkbox checked={accepted} onCheckedChange={(v) => setAccepted(v === true)} className="mt-0.5" data-testid="profile-confirm-checkbox" />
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
            disabled={!isValidQuantity || !accepted || !member || purchase.isPending}
            onClick={() => purchase.mutate()}
          >
            {purchase.isPending ? 'در حال انتقال به درگاه...' : 'پرداخت و خرید'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
