// فاز ۱۷ گام ۴ (سند بخش ۲): دفتر سرمایهٔ یک ذی‌نفع — مثل صورت‌حساب بانکی.
//
// ⚠️ ستون تاریخ عمداً `occurredAt` را نشان می‌دهد نه `createdAt` (تلهٔ ۶-۵). وقتی این دو
// فرق دارند (ثبت با تأخیر)، تاریخ ثبت هم زیرش می‌آید تا معلوم باشد چرا ترتیب دفتر با
// ترتیب ورود داده یکی نیست.
'use client'

import { useState } from 'react'
import { JalaliDatePicker, toJalali } from '@atlas/persian-date'
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Skeleton,
  Textarea,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useCapitalLedger, useCreateCapitalMove } from '../hooks/use-stakeholders'
import { CAPITAL_MOVE_LABEL, type CapitalMoveKind, type StakeholderRow } from '../types'

const MANUAL_KINDS = ['CONTRIBUTION', 'WITHDRAWAL', 'ADJUSTMENT'] as const
type ManualKind = (typeof MANUAL_KINDS)[number]

const KIND_VARIANT: Partial<Record<CapitalMoveKind, 'success' | 'destructive' | 'info' | 'warning'>> = {
  CONTRIBUTION: 'success',
  CREDIT_OPEN: 'info',
  CREDIT_CLOSE: 'warning',
  WITHDRAWAL: 'destructive',
  LOSS_ABSORBED: 'destructive',
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  stakeholder: StakeholderRow | null
}

export function CapitalLedgerSheet({ open, onOpenChange, stakeholder }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>دفتر سرمایه — {stakeholder?.name ?? ''}</SheetTitle>
        </SheetHeader>
        {open && stakeholder && <LedgerBody stakeholder={stakeholder} />}
      </SheetContent>
    </Sheet>
  )
}

function LedgerBody({ stakeholder }: { stakeholder: StakeholderRow }) {
  const { formatMoney: fmt, parseMoneyInput, rialEquivalentHint, unitLabel, display } = useMoney()
  const query = useCapitalLedger(stakeholder.id)
  const createMove = useCreateCapitalMove(stakeholder.id)

  const [showForm, setShowForm] = useState(false)
  const [kind, setKind] = useState<ManualKind>('CONTRIBUTION')
  const [amount, setAmount] = useState(0)
  const [occurredAt, setOccurredAt] = useState(new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')

  const moves = query.data?.data.moves ?? []
  const balance = query.data?.data.capitalBalance ?? stakeholder.capitalBalance

  // 🔴 `amount` همیشه ریال است (مثل هر مقدار ذخیره‌شده). این فیلد **کنترل‌شده** است، پس
  // عددی که به کاربر پس داده می‌شود باید در همان واحدی باشد که تایپ می‌کند، وگرنه هر
  // کاراکتر در حالت تومان ۱۰ برابر برمی‌گردد. تقسیم فقط نمایشی است (PACK §«۴»،«۵»).
  const amountShown = display.unit === 'TOMAN' ? amount / 10 : amount
  const amountHint = rialEquivalentHint(amount)

  const needsNote = kind === 'ADJUSTMENT'
  const canSubmit =
    amount !== 0 && Boolean(occurredAt) && (!needsNote || Boolean(note.trim())) && !createMove.isPending

  async function handleSubmit() {
    if (!canSubmit) return
    await createMove.mutateAsync({ kind, amount, occurredAt, note: note.trim() || null })
    setShowForm(false)
    setAmount(0)
    setNote('')
  }

  return (
    <SheetBody className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">مانده سرمایه</span>
          <span className="text-lg font-semibold font-mono">{fmt(balance)}</span>
        </div>
        <Button variant={showForm ? 'outline' : 'primary'} size="sm" onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'انصراف' : 'ثبت حرکت دستی'}
        </Button>
      </div>

      {showForm && (
        <div className="space-y-3 rounded-md border border-border p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>نوع حرکت</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as ManualKind)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CONTRIBUTION">آوردهٔ نقدی</SelectItem>
                  <SelectItem value="WITHDRAWAL">برداشت</SelectItem>
                  <SelectItem value="ADJUSTMENT">اصلاح دستی</SelectItem>
                </SelectContent>
              </Select>
              {/* آوردهٔ اعتباری و تسویه‌اش عمداً این‌جا نیستند: فقط از مسیر خودکار فاکتور
                  و پرداخت ساخته می‌شوند تا با دفتر بدهی هم‌خوان بمانند (تلهٔ ۶-۲) */}
            </div>
            <div className="space-y-1.5">
              <Label>تاریخ رویداد <span className="text-destructive">*</span></Label>
              <JalaliDatePicker value={occurredAt} onChange={setOccurredAt} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="move-amount">مبلغ ({unitLabel}) <span className="text-destructive">*</span></Label>
            <Input
              id="move-amount"
              dir="ltr"
              inputMode="numeric"
              value={amountShown.toLocaleString('en-US', { maximumFractionDigits: 1 })}
              onChange={(e) => setAmount(parseMoneyInput(e.target.value) ?? 0)}
            />
            {/* OQ-9 = ب — زیر فیلد، معادل ریالی؛ در حالت ریال این متن `null` است و چیزی
                رندر نمی‌شود. */}
            {amountHint && <p className="text-xs text-muted-foreground">{amountHint}</p>}
            {kind === 'ADJUSTMENT' && (
              <p className="text-xs text-muted-foreground">برای کاهش سرمایه، عدد را با «-» وارد کنید.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="move-note">
              توضیح {needsNote && <span className="text-destructive">*</span>}
            </Label>
            <Textarea
              id="move-note"
              rows={2}
              placeholder={needsNote ? 'دلیل اصلاح — اجباری' : 'اختیاری'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <Button variant="primary" size="sm" disabled={!canSubmit} onClick={handleSubmit}>
            {createMove.isPending ? 'در حال ثبت...' : 'ثبت حرکت'}
          </Button>
        </div>
      )}

      {query.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
        </div>
      ) : moves.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">
          هنوز هیچ حرکتی در دفتر سرمایهٔ این شخص ثبت نشده.
        </p>
      ) : (
        <div className="space-y-2">
          {moves.map((move) => {
            const eventDay = move.occurredAt.slice(0, 10)
            const recordDay = move.createdAt.slice(0, 10)
            return (
              <div key={move.id} className="rounded-md border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant={KIND_VARIANT[move.kind] ?? 'secondary'} appearance="light" size="sm">
                      {CAPITAL_MOVE_LABEL[move.kind]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{toJalali(move.occurredAt)}</span>
                    {eventDay !== recordDay && (
                      <span className="text-[11px] text-muted-foreground">
                        (ثبت: {toJalali(move.createdAt)})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-sm ${move.amount < 0 ? 'text-destructive' : 'text-foreground'}`}
                    >
                      {move.amount < 0 ? '−' : '+'}
                      {fmt(Math.abs(move.amount))}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      مانده: {fmt(move.balanceAfter)}
                    </span>
                  </div>
                </div>
                {(move.purchaseInvoice || move.note) && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {move.purchaseInvoice && <span>فاکتور خرید #{move.purchaseInvoice.number}</span>}
                    {move.note && <span>{move.note}</span>}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </SheetBody>
  )
}
