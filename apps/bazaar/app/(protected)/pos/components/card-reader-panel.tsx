// فاز ۱۱ — پرداخت با کارتخوان داخل دیالوگ پرداخت.
//
// 🔴 قاعده‌ای که کل این کامپوننت حولش ساخته شده: **TIMEOUT/UNKNOWN یعنی «نمی‌دانیم»،
// نه «ناموفق»**. در آن حالت هیچ دکمهٔ «دوباره تلاش کن» نشان داده نمی‌شود؛ فقط از
// اپراتور خواسته می‌شود روی خود دستگاه ببیند پول کسر شده یا نه و نتیجه را ثبت کند.
// یک دکمهٔ «تلاش مجدد» ساده این‌جا یعنی احتمال دو بار شارژ کردن مشتری.
'use client'

import { useState } from 'react'
import { Button, Input, KeenIcon, Label } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import {
  useCardReaderTerminals,
  useRequestCardPayment,
  useResolveCardPayment,
  type CardPaymentOutcome,
} from '../hooks/use-card-payment'

interface Props {
  invoiceId: string
  amount: number
  /** اپراتور تصمیم گرفت به‌جای کارتخوان، پرداخت را دستی ثبت کند */
  onFallbackToManual: (extra: { terminalRef?: string; cardMask?: string }) => void
  onPaid: () => void
  onBack: () => void
}

export function CardReaderPanel({ invoiceId, amount, onFallbackToManual, onPaid, onBack }: Props) {
  // فقط نمایش — `amount` همان ریالی است که کارت ۱۳ بی‌هیچ تبدیلی به دستگاه می‌فرستد
  const { formatMoney: fmt } = useMoney()
  const terminalsQuery = useCardReaderTerminals()
  const terminals = (terminalsQuery.data?.data ?? []).filter((t) => t.isActive)

  const [terminalId, setTerminalId] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<CardPaymentOutcome | null>(null)
  const [resolveRef, setResolveRef] = useState('')
  const [resolveMask, setResolveMask] = useState('')

  const request = useRequestCardPayment(invoiceId)
  const resolve = useResolveCardPayment()

  const selectedTerminal =
    terminals.find((t) => t.id === terminalId) ?? terminals.find((t) => t.isDefault) ?? terminals[0] ?? null

  const start = async () => {
    setOutcome(null)
    try {
      const res = await request.mutateAsync(selectedTerminal?.id ?? null)
      setOutcome(res.data)
      if (res.data.status === 'SUCCESS') onPaid()
    } catch (err) {
      // خطای خودِ درخواست (مثلاً ۴۰۹ تراکنش باز) — پیام سرور را نشان می‌دهیم
      setOutcome({
        paymentId: '',
        refId: '',
        status: 'UNKNOWN',
        message: err instanceof Error ? err.message : 'درخواست پرداخت انجام نشد',
        terminalRef: null,
        cardMask: null,
        terminalName: selectedTerminal?.name ?? '',
        driver: selectedTerminal?.driver ?? 'MANUAL',
        amount,
        manual: false,
      })
    }
  }

  const doResolve = async (status: 'SUCCESS' | 'FAILED') => {
    if (!outcome?.paymentId) return
    await resolve.mutateAsync({
      paymentId: outcome.paymentId,
      status,
      terminalRef: resolveRef.trim() || undefined,
      cardMask: resolveMask.trim() || undefined,
    })
    if (status === 'SUCCESS') onPaid()
    else {
      setOutcome(null)
      setResolveRef('')
      setResolveMask('')
    }
  }

  // ── هیچ ترمینالی تعریف نشده: همان مسیر دستی امروز ──────────────────────────
  if (!terminalsQuery.isLoading && terminals.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">
          هیچ ترمینال کارتخوانی تعریف نشده است. مبلغ را روی دستگاه بزنید و شمارهٔ پیگیری را
          این‌جا وارد کنید.
        </p>
        <ManualFields
          onSubmit={onFallbackToManual}
          amount={amount}
          onBack={onBack}
        />
      </div>
    )
  }

  // ── نتیجه رسیده ────────────────────────────────────────────────────────────
  if (outcome) {
    if (outcome.status === 'SUCCESS') {
      return (
        <div className="space-y-2 text-center">
          <div className="flex items-center justify-center gap-2 text-success text-sm font-medium">
            <KeenIcon icon="check-circle" className="size-5" />
            {outcome.message}
          </div>
          {outcome.terminalRef && (
            <p className="text-xs text-muted-foreground font-mono" dir="ltr">
              RRN: {outcome.terminalRef}
            </p>
          )}
        </div>
      )
    }

    if (outcome.status === 'FAILED' || outcome.status === 'CANCELLED') {
      // ناموفقِ قطعی: تلاش دوباره بی‌خطر است، چون دستگاه صریحاً گفته پول کسر نشده
      return (
        <div className="space-y-3">
          <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            {outcome.message}
          </div>
          <div className="flex gap-2">
            <Button variant="primary" className="flex-1" onClick={start} disabled={request.isPending}>
              تلاش دوباره
            </Button>
            <Button variant="outline" className="flex-1" onClick={onBack}>
              روش دیگر
            </Button>
          </div>
        </div>
      )
    }

    // TIMEOUT / UNKNOWN — عمداً بدون دکمهٔ «تلاش دوباره»
    return (
      <div className="space-y-3">
        <div className="rounded-md border-2 border-warning bg-warning/10 p-3 space-y-1">
          <div className="flex items-start gap-2">
            <KeenIcon icon="information-5" className="size-5 text-warning shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-warning-foreground">{outcome.message}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            ⚠️ دوباره نزنید. اول روی خود دستگاه ببینید تراکنش انجام شده یا نه، بعد این‌جا
            تعیین تکلیف کنید.
          </p>
        </div>

        {outcome.paymentId ? (
          <>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">اگر روی دستگاه موفق بوده:</Label>
              <Input
                dir="ltr"
                placeholder="شمارهٔ پیگیری (الزامی)"
                value={resolveRef}
                onChange={(e) => setResolveRef(e.target.value)}
              />
              <Input
                dir="ltr"
                placeholder="۴ رقم آخر کارت (اختیاری)"
                value={resolveMask}
                onChange={(e) => setResolveMask(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="primary"
                className="flex-1"
                disabled={!resolveRef.trim() || resolve.isPending}
                onClick={() => doResolve('SUCCESS')}
              >
                موفق بود
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                disabled={resolve.isPending}
                onClick={() => doResolve('FAILED')}
              >
                انجام نشد
              </Button>
            </div>
          </>
        ) : (
          <Button variant="outline" className="w-full" onClick={onBack}>
            بازگشت
          </Button>
        )}
      </div>
    )
  }

  // ── حالت اولیه ─────────────────────────────────────────────────────────────
  return (
    <div className="space-y-3">
      {terminals.length > 1 && (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">دستگاه</Label>
          <select
            className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
            value={selectedTerminal?.id ?? ''}
            onChange={(e) => setTerminalId(e.target.value || null)}
          >
            {terminals.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.isDefault ? ' (پیش‌فرض)' : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedTerminal?.driver === 'MANUAL' ? (
        <>
          <p className="text-xs text-muted-foreground">
            ترمینال «{selectedTerminal.name}» روی حالت دستی است — مبلغ {fmt(amount)} را روی
            دستگاه بزنید و شمارهٔ پیگیری را وارد کنید.
          </p>
          <ManualFields onSubmit={onFallbackToManual} amount={amount} onBack={onBack} />
        </>
      ) : (
        <>
          {selectedTerminal?.driver === 'MOCK' && (
            <p className="text-xs text-warning">
              ⚠️ این ترمینال شبیه‌ساز است — هیچ پول واقعی جابه‌جا نمی‌شود.
            </p>
          )}
          <Button variant="primary" className="w-full h-11" onClick={start} disabled={request.isPending}>
            {request.isPending ? (
              <>
                <span className="me-2 size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                منتظر دستگاه... ({selectedTerminal?.timeoutSeconds ?? 90} ثانیه)
              </>
            ) : (
              <>
                <KeenIcon icon="credit-cart" className="me-2 size-4" />
                ارسال {fmt(amount)} به دستگاه
              </>
            )}
          </Button>
          <button
            type="button"
            className="text-xs text-muted-foreground underline-offset-2 hover:underline"
            onClick={onBack}
            disabled={request.isPending}
          >
            بازگشت به انتخاب روش
          </button>
        </>
      )}
    </div>
  )
}

function ManualFields({
  onSubmit,
  amount,
  onBack,
}: {
  onSubmit: (extra: { terminalRef?: string; cardMask?: string }) => void
  amount: number
  onBack: () => void
}) {
  const { formatMoney: fmt } = useMoney()
  const [terminalRef, setTerminalRef] = useState('')
  const [cardMask, setCardMask] = useState('')
  return (
    <>
      <Input
        dir="ltr"
        placeholder="شمارهٔ پیگیری (اختیاری)"
        value={terminalRef}
        onChange={(e) => setTerminalRef(e.target.value)}
      />
      <Input
        dir="ltr"
        placeholder="۴ رقم آخر کارت (اختیاری)"
        value={cardMask}
        onChange={(e) => setCardMask(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
      />
      <div className="flex gap-2">
        <Button
          variant="primary"
          className="flex-1"
          onClick={() =>
            onSubmit({
              terminalRef: terminalRef.trim() || undefined,
              cardMask: cardMask.trim() || undefined,
            })
          }
        >
          ثبت {fmt(amount)}
        </Button>
        <Button variant="outline" onClick={onBack}>
          بازگشت
        </Button>
      </div>
    </>
  )
}
