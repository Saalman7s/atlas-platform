// فاز ۱۷ گام ۱، ۴ و ۵ — ثبت/ویرایش پرداخت خروجی (بابت فاکتور خرید یا سند هزینه).
//
// ⚠️ انتخاب «پرداخت‌کننده» مهم‌ترین فیلد این فرم است و به همین دلیل توضیح دارد:
//   • صندوق شرکت  ⟹ فقط بدهی کم می‌شود
//   • یک ذی‌نفع    ⟹ هم‌زمان «آوردهٔ نقدی» او در دفتر سرمایه باز می‌شود (سند بند ۶-۱)
// این تصمیم بعداً از روی حافظه قابل بازسازی نیست (بخش ۷ سند) — پس سر همان اولین پرداخت
// باید درست ثبت شود، نه بعداً. ولی اگر غلط ثبت شد، همین فرم در حالت ویرایش هم قابل
// اصلاح است — سرور (`/api/payments-out/[id]` PATCH) حرکت‌های سرمایهٔ قبلی را حذف و از
// نو می‌سازد، نه patch جزئی مبلغشان (سند تلهٔ ۶-۱، تعمیم‌یافته).
'use client'

import { useState } from 'react'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useStakeholders } from '../../stakeholders/hooks/use-stakeholders'
import { useCreatePaymentOut, useUpdatePaymentOut } from '../hooks/use-purchases'
import type { PaymentOutRow } from '../types'

const COMPANY_CASH = '__company__'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** یکی از این دو باید پر باشد — سرور هم همین را الزام می‌کند */
  purchaseInvoiceId?: string
  expenseDocId?: string
  /** مانده قابل پرداخت — پیش‌فرض مبلغ و سقف اعتبارسنجی سمت کلاینت. در حالت ویرایش،
      این عدد باید مانده + مبلغ خودِ همین پرداخت باشد (فراخوان مسئول این جمع است) */
  remaining: number
  title: string
  /** پر یعنی حالت ویرایش همین پرداخت، نه ثبت پرداخت جدید */
  payment?: PaymentOutRow
}

export function PaymentOutDialog({
  open,
  onOpenChange,
  purchaseInvoiceId,
  expenseDocId,
  remaining,
  title,
  payment,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        {/* فرم فقط وقتی دیالوگ باز است mount می‌شود، پس مقدارهای اولیه با useState
            خوانده می‌شوند و افکت ریست لازم نیست (همان الگوی exhibition-form-sheet) */}
        {open && (
          <PaymentOutForm
            purchaseInvoiceId={purchaseInvoiceId}
            expenseDocId={expenseDocId}
            remaining={remaining}
            payment={payment}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function PaymentOutForm({
  purchaseInvoiceId,
  expenseDocId,
  remaining,
  payment,
  onDone,
}: {
  purchaseInvoiceId?: string
  expenseDocId?: string
  remaining: number
  payment?: PaymentOutRow
  onDone: () => void
}) {
  const { formatMoney: fmt, parseMoneyInput, rialEquivalentHint, display } = useMoney()
  const toInput = (rial: number) => display.unit === 'TOMAN'
    ? Math.round(rial / 10).toLocaleString('en-US')
    : rial.toLocaleString('en-US')
  const [amount, setAmount] = useState(payment?.amount ?? remaining)
  const [method, setMethod] = useState<'CASH' | 'CARD_TRANSFER' | 'CARD_READER'>(payment?.method ?? 'CARD_TRANSFER')
  const [paidAt, setPaidAt] = useState(payment?.paidAt.slice(0, 10) ?? new Date().toISOString().slice(0, 10))
  const [payer, setPayer] = useState<string>(payment?.paidByStakeholderId ?? COMPANY_CASH)
  const [ref, setRef] = useState(payment?.ref ?? '')
  const [cardMask, setCardMask] = useState(payment?.cardMask ?? '')

  const stakeholdersQuery = useStakeholders()
  const stakeholders = stakeholdersQuery.data?.data.items ?? []
  const createPayment = useCreatePaymentOut()
  const updatePayment = useUpdatePaymentOut()
  const isPending = createPayment.isPending || updatePayment.isPending

  const tooMuch = amount > remaining
  const canSubmit = amount > 0 && !tooMuch && Boolean(paidAt) && !isPending

  async function handleSubmit() {
    if (!canSubmit) return
    const payload = {
      amount,
      method,
      paidAt,
      paidByStakeholderId: payer === COMPANY_CASH ? null : payer,
      ref: ref.trim() || null,
      cardMask: cardMask.trim() || null,
    }
    if (payment) {
      await updatePayment.mutateAsync({ id: payment.id, ...payload })
    } else {
      await createPayment.mutateAsync({
        purchaseInvoiceId: purchaseInvoiceId ?? null,
        expenseDocId: expenseDocId ?? null,
        ...payload,
      })
    }
    onDone()
  }

  return (
    <>
      <DialogBody className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="payout-amount">مبلغ <span className="text-destructive">*</span></Label>
          <Input
            id="payout-amount"
            dir="ltr"
            inputMode="numeric"
            value={toInput(amount)}
            onChange={(e) => setAmount(parseMoneyInput(e.target.value) ?? 0)}
          />
          {rialEquivalentHint(amount || null) && (
            <p className="text-[11px] text-muted-foreground">{rialEquivalentHint(amount || null)}</p>
          )}
          <p className="text-xs text-muted-foreground">
            مانده قابل پرداخت: {fmt(remaining)} — پرداخت جزئی مجاز است؛ بقیه
            به‌عنوان مانده اعتباری باقی می‌ماند.
          </p>
          {tooMuch && <p className="text-xs text-destructive">مبلغ از مانده بیشتر است.</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>روش پرداخت</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as typeof method)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CARD_TRANSFER">کارت به کارت</SelectItem>
                <SelectItem value="CASH">نقدی</SelectItem>
                <SelectItem value="CARD_READER">کارتخوان</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>تاریخ پرداخت <span className="text-destructive">*</span></Label>
            <JalaliDatePicker value={paidAt} onChange={setPaidAt} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>پرداخت‌کننده</Label>
          <Select value={payer} onValueChange={setPayer}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={COMPANY_CASH}>صندوق شرکت</SelectItem>
              {stakeholders.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name} ({s.kind === 'PARTNER' ? 'شریک' : 'سرمایه‌گذار'})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground leading-6">
            {payer === COMPANY_CASH
              ? 'پول از صندوق شرکت می‌رود — فقط بدهی کم می‌شود.'
              : 'این شخص مستقیماً پرداخت کرده — هم‌زمان «آوردهٔ نقدی» او در دفتر سرمایه ثبت می‌شود.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="payout-ref">شمارهٔ پیگیری / چک</Label>
            <Input
              id="payout-ref"
              dir="ltr"
              placeholder="اختیاری"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
            />
          </div>
          {/* چهار رقم آخر کارت. چند بار کشیدن کارت روی یک فاکتور کاملاً عادی است (بسته
              به نظر فروشنده) — هر بار یک ردیف پرداخت جدا با کارت خودش. */}
          <div className="space-y-1.5">
            <Label htmlFor="payout-card">چهار رقم آخر کارت</Label>
            <Input
              id="payout-card"
              dir="ltr"
              inputMode="numeric"
              maxLength={4}
              placeholder="اختیاری"
              value={cardMask}
              onChange={(e) => setCardMask(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          </div>
        </div>
      </DialogBody>

      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={isPending}>انصراف</Button>
        <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
          {isPending ? 'در حال ثبت...' : payment ? 'ذخیرهٔ تغییرات' : 'ثبت پرداخت'}
        </Button>
      </DialogFooter>
    </>
  )
}
