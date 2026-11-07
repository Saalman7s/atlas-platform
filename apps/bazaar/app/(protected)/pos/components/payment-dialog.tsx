// دیالوگ دریافت پرداخت.
//
// ۱۴۰۵/۰۶/۰۹ — سه تغییر:
//  ۱. کارتخوان شبکه‌ای (فاز ۱۱) از راه CardReaderPanel وصل شد.
//  ۲. گرد کردن مبلغ نقدی (فاز ۱۵) — مبلغ دریافتی نقدی به مضرب تنظیم‌شده گرد می‌شود و
//     اختلافش صریح نشان داده می‌شود، نه این‌که بی‌صدا در جیب کسی برود.
//  ۳. حالت داخلی دیگر با useEffect ری‌ست نمی‌شود؛ خودِ دیالوگ با `key` از نو mount
//     می‌شود. افکت قبلی یک setState همزمان بود که رندر آبشاری می‌ساخت (خطای eslint).
'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button, Input, KeenIcon } from '@atlas/ui'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@atlas/ui'
import { ACTIVE_SHIFT_KEY } from '../../shifts/hooks/use-shifts'
import { useMoney } from '@/hooks/use-money'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import { roundCash } from '@/lib/store-settings'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { CardReaderPanel } from './card-reader-panel'
import type { InvoiceRow } from '../types'

type PaymentMethod = 'CASH' | 'CARD_READER' | 'CARD_TRANSFER'

interface PaymentRow {
  method: PaymentMethod
  amount: string // رشته برای input
  terminalRef?: string
  cardMask?: string
}

const METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH:          'نقدی',
  CARD_READER:   'کارتخوان',
  CARD_TRANSFER: 'کارت به کارت',
}

const METHOD_ICON: Record<PaymentMethod, string> = {
  CASH:          'dollar',
  CARD_READER:   'credit-cart',
  CARD_TRANSFER: 'two-credit-cart',
}

function useRecordPayments(invoiceId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payments: { method: PaymentMethod; amount: number; terminalRef?: string; cardMask?: string }[]) =>
      apiFetch<{ success: true }>(`/api/invoices/${invoiceId}/payments`, jsonBody('POST', { payments })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ACTIVE_SHIFT_KEY })
      qc.invalidateQueries({ queryKey: ['bazaar-invoices'] })
      toast.success('پرداخت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

interface Props {
  invoice: InvoiceRow | null
  open: boolean
  onClose: () => void
}

export function PaymentDialog({ invoice, open, onClose }: Props) {
  if (!invoice) return null
  // ری‌ست حالت با remount، نه با افکت — هر فاکتور دیالوگ تازهٔ خودش را می‌گیرد
  return <PaymentDialogInner key={invoice.id} invoice={invoice} open={open} onClose={onClose} />
}

function PaymentDialogInner({ invoice, open, onClose }: Props & { invoice: InvoiceRow }) {
  const { settings } = useStoreSettings()
  const { formatMoney: fmt, parseMoneyInput, rialEquivalentHint, unitLabel, display } = useMoney()
  const [mode, setMode] = useState<'single' | 'split' | 'card'>('single')
  const [rows, setRows] = useState<PaymentRow[]>([
    { method: 'CASH', amount: '' },
    { method: 'CARD_READER', amount: '' },
  ])
  const [singleMethod, setSingleMethod] = useState<PaymentMethod | null>(null)
  const [singleTerminalRef, setSingleTerminalRef] = useState('')
  const [singleCardMask, setSingleCardMask] = useState('')
  const [paid, setPaid] = useState(false)
  const record = useRecordPayments(invoice.id)

  const customerAmount = invoice.customerAmount
  const hasSponsor = invoice.sponsorAmount > 0
  // ۰۴ ۱۴۰۵/۰۸/۰۳ (کارت ۱۸c بند ۳-ب): فقط شمارش — هیچ مبلغی این‌جا تغییر نمی‌کند
  const freebieCount = invoice.items.filter((i) => i.isFreebie).length

  // گرد کردن فقط روی نقدی. مبلغ خود فاکتور دست‌نخورده می‌ماند.
  const roundedCash = roundCash(customerAmount, settings.cashRoundingStep)
  const roundingDelta = roundedCash - customerAmount

  // 🔴 فیلدِ مبلغِ پرداخت در واحدِ **نمایش** تایپ می‌شود؛ خروجی همیشه ریال است
  // (PACK §«۴» — تبدیلِ مرزِ ورودی، نه یک ×۱۰ در منطق). قبلاً parseInt خام بود، یعنی
  // زیر «نمایش تومان» عددِ تایپ‌شده ریال خوانده می‌شد و پرداختِ ثبت‌شده ۱۰ برابر
  // کم می‌شد — بدترین جای ممکن برای خطای واحد.
  const toNum = (s: string) => parseMoneyInput(s) ?? 0
  // OQ-9 = ب — معادل ریالیِ همان چیزی که اپراتور تایپ کرده، زیر همان فیلد
  const amountHint = (raw: string) => rialEquivalentHint(parseMoneyInput(raw))
  const totalEntered = rows.reduce((s, r) => s + toNum(r.amount), 0)
  const remaining = customerAmount - totalEntered
  const splitValid = remaining === 0 && rows.every((r) => toNum(r.amount) > 0)

  const submitPayments = async (
    payments: { method: PaymentMethod; amount: number; terminalRef?: string; cardMask?: string }[],
  ) => {
    await record.mutateAsync(payments)
    setPaid(true)
  }

  const handleSingleMethod = async (method: PaymentMethod, extra?: { terminalRef?: string; cardMask?: string }) => {
    await submitPayments([
      {
        method,
        amount: method === 'CASH' ? roundedCash : customerAmount,
        terminalRef: extra?.terminalRef,
        cardMask: extra?.cardMask,
      },
    ])
  }

  const updateRow = (idx: number, field: Partial<PaymentRow>) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...field } : r)))
  }

  const chooseMethod = (m: PaymentMethod) => {
    if (m === 'CASH') return handleSingleMethod('CASH')
    if (m === 'CARD_READER') return setMode('card')
    setSingleMethod(m)
  }

  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && onClose()}>
      <AlertDialogContent className="max-w-sm">
        <AlertDialogHeader>
          <AlertDialogTitle>دریافت پرداخت — فاکتور #{invoice.number}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-1 text-sm">
              {freebieCount > 0 && (
                <div className="flex justify-between text-muted-foreground" data-testid="payment-dialog-freebie-count">
                  <span>اشانتیون</span>
                  <span className="font-mono">{freebieCount.toLocaleString('fa-IR')} قلم</span>
                </div>
              )}
              {hasSponsor && (
                <>
                  <div className="flex justify-between text-muted-foreground">
                    <span>تخفیف فروشگاهی</span>
                    <span className="font-mono text-success">{fmt(invoice.discountAmount)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>سهم شرکت پشتیبان</span>
                    <span className="font-mono text-success">{fmt(invoice.sponsorAmount)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between font-semibold text-foreground">
                <span>سهم مشتری (مبلغ دریافتی)</span>
                <span className="font-mono">{fmt(customerAmount)}</span>
              </div>
              {roundingDelta !== 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>نقدی پس از گرد کردن</span>
                  <span className="font-mono">
                    {fmt(roundedCash)}
                    <span className="ms-1 text-xs">
                      ({roundingDelta > 0 ? '+' : '−'}
                      {fmt(Math.abs(roundingDelta))})
                    </span>
                  </span>
                </div>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-3 py-2">
          {paid ? (
            <div className="space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 text-success text-sm font-medium">
                <KeenIcon icon="check-circle" className="size-5" />
                پرداخت با موفقیت ثبت شد
              </div>
              <Button
                variant="primary"
                className="w-full"
                onClick={() => window.open(`/invoices/${invoice.id}/receipt`, '_blank')}
              >
                <KeenIcon icon="printer" className="me-2 size-4" />
                چاپ فیش
              </Button>
            </div>
          ) : mode === 'card' ? (
            <CardReaderPanel
              invoiceId={invoice.id}
              amount={customerAmount}
              onPaid={() => setPaid(true)}
              onFallbackToManual={(extra) => handleSingleMethod('CARD_READER', extra)}
              onBack={() => setMode('single')}
            />
          ) : mode === 'single' ? (
            singleMethod ? (
              <>
                <p className="text-xs text-muted-foreground">جزئیات {METHOD_LABEL[singleMethod]} (اختیاری):</p>
                <Input
                  placeholder="شمارهٔ پیگیری (اختیاری)"
                  value={singleTerminalRef}
                  onChange={(e) => setSingleTerminalRef(e.target.value)}
                />
                <Input
                  placeholder="۴ رقم آخر کارت (اختیاری)"
                  value={singleCardMask}
                  onChange={(e) => setSingleCardMask(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
                />
                <button
                  type="button"
                  className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                  onClick={() => setSingleMethod(null)}
                >
                  بازگشت به انتخاب روش
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">روش پرداخت را انتخاب کنید:</p>
                <div className="grid grid-cols-1 gap-2">
                  {(['CASH', 'CARD_READER', 'CARD_TRANSFER'] as PaymentMethod[]).map((m) => (
                    <Button
                      key={m}
                      variant="outline"
                      className="justify-start h-11"
                      disabled={record.isPending}
                      onClick={() => chooseMethod(m)}
                    >
                      <KeenIcon icon={METHOD_ICON[m]} className="me-2 size-4" />
                      {METHOD_LABEL[m]}
                      {m === 'CASH' && roundingDelta !== 0 && (
                        <span className="ms-auto font-mono text-xs text-muted-foreground">
                          {fmt(roundedCash)}
                        </span>
                      )}
                    </Button>
                  ))}
                </div>
                <button
                  type="button"
                  className="text-xs text-primary underline-offset-2 hover:underline"
                  onClick={() => setMode('split')}
                >
                  پرداخت ترکیبی (چند روش)
                </button>
              </>
            )
          ) : (
            <>
              {rows.map((row, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex gap-2">
                    <select
                      value={row.method}
                      onChange={(e) => updateRow(idx, { method: e.target.value as PaymentMethod })}
                      className="rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                    >
                      {(['CASH', 'CARD_READER', 'CARD_TRANSFER'] as PaymentMethod[]).map((m) => (
                        <option key={m} value={m}>{METHOD_LABEL[m]}</option>
                      ))}
                    </select>
                    <Input
                      type="number"
                      min="0"
                      // زیر تومان مبلغ می‌تواند یک رقم اعشار داشته باشد (NQ-3 = الف)
                      step={display.unit === 'TOMAN' ? 0.1 : 1}
                      className="flex-1"
                      placeholder={`مبلغ (${unitLabel})`}
                      value={row.amount}
                      onChange={(e) => updateRow(idx, { amount: e.target.value })}
                    />
                  </div>
                  {amountHint(row.amount) && (
                    <p className="text-xs text-muted-foreground">{amountHint(row.amount)}</p>
                  )}
                  {row.method !== 'CASH' && (
                    <div className="flex gap-2">
                      <Input
                        className="flex-1"
                        placeholder="شمارهٔ پیگیری (اختیاری)"
                        value={row.terminalRef ?? ''}
                        onChange={(e) => updateRow(idx, { terminalRef: e.target.value })}
                      />
                      <Input
                        className="flex-1"
                        placeholder="۴ رقم آخر کارت (اختیاری)"
                        value={row.cardMask ?? ''}
                        onChange={(e) => updateRow(idx, { cardMask: e.target.value.replace(/[^\d]/g, '').slice(0, 4) })}
                      />
                    </div>
                  )}
                </div>
              ))}
              <div className={`text-xs flex justify-between ${remaining !== 0 ? 'text-destructive' : 'text-success'}`}>
                <span>مانده</span>
                <span className="font-mono">{fmt(remaining)}</span>
              </div>
              <button
                type="button"
                className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                onClick={() => setMode('single')}
              >
                بازگشت به روش ساده
              </button>
            </>
          )}
        </div>

        <AlertDialogFooter>
          {paid ? (
            <Button variant="outline" onClick={onClose}>بستن</Button>
          ) : (
            <>
              <Button variant="outline" onClick={onClose} disabled={record.isPending}>انصراف</Button>
              {mode === 'single' && singleMethod && (
                <Button
                  variant="primary"
                  disabled={record.isPending}
                  onClick={() => handleSingleMethod(singleMethod, {
                    terminalRef: singleTerminalRef.trim() || undefined,
                    cardMask: singleCardMask.trim() || undefined,
                  })}
                >
                  {record.isPending ? 'در حال ثبت...' : 'ثبت پرداخت'}
                </Button>
              )}
              {mode === 'split' && (
                <Button
                  variant="primary"
                  disabled={!splitValid || record.isPending}
                  onClick={() =>
                    submitPayments(
                      rows.map((r) => ({
                        method: r.method,
                        amount: toNum(r.amount),
                        terminalRef: r.terminalRef?.trim() || undefined,
                        cardMask: r.cardMask?.trim() || undefined,
                      })),
                    )
                  }
                >
                  {record.isPending ? 'در حال ثبت...' : 'ثبت پرداخت'}
                </Button>
              )}
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
