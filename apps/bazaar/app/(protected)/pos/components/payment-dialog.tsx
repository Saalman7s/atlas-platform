'use client'

import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button, Input, KeenIcon } from '@atlas/ui'
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@atlas/ui'
import { ACTIVE_SHIFT_KEY } from '../../shifts/hooks/use-shifts'
import { formatToman } from '../../products/lib/format'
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

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: unknown
  try { json = text ? JSON.parse(text) : {} } catch { throw new Error(`پاسخ نامعتبر (${res.status})`) }
  if (!res.ok) throw new Error((json as { error?: string })?.error ?? `خطای سرور (${res.status})`)
  return json as T
}

function useRecordPayments(invoiceId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payments: { method: PaymentMethod; amount: number; terminalRef?: string; cardMask?: string }[]) =>
      apiFetch<{ success: true }>(`/api/invoices/${invoiceId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payments }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ACTIVE_SHIFT_KEY })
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
  const [mode, setMode] = useState<'single' | 'split'>('single')
  const [rows, setRows] = useState<PaymentRow[]>([
    { method: 'CASH', amount: '' },
    { method: 'CARD_READER', amount: '' },
  ])
  const [singleMethod, setSingleMethod] = useState<PaymentMethod | null>(null)
  const [singleTerminalRef, setSingleTerminalRef] = useState('')
  const [singleCardMask, setSingleCardMask] = useState('')
  const [paid, setPaid] = useState(false)
  const record = useRecordPayments(invoice?.id ?? '')

  // هر بار دیالوگ برای فاکتور تازه‌ای باز می‌شود، حالت قبلی (روش انتخاب‌شده، فیلدها،
  // پیام موفقیت) نباید بماند
  useEffect(() => {
    if (open) {
      setMode('single')
      setRows([{ method: 'CASH', amount: '' }, { method: 'CARD_READER', amount: '' }])
      setSingleMethod(null)
      setSingleTerminalRef('')
      setSingleCardMask('')
      setPaid(false)
    }
  }, [open, invoice?.id])

  if (!invoice) return null

  const customerAmount = invoice.customerAmount
  const hasSponsor     = invoice.sponsorAmount > 0

  // مبلغ واقعی هر ردیف
  const toNum = (s: string) => parseInt(s.replace(/[^\d]/g, ''), 10) || 0
  const totalEntered = mode === 'single'
    ? customerAmount
    : rows.reduce((s, r) => s + toNum(r.amount), 0)

  const remaining = customerAmount - totalEntered
  const isValid   = mode === 'single' || (remaining === 0 && rows.every((r) => toNum(r.amount) > 0))

  const handleSingleMethod = async (method: PaymentMethod, extra?: { terminalRef?: string; cardMask?: string }) => {
    await record.mutateAsync([{
      method,
      amount: customerAmount,
      terminalRef: extra?.terminalRef,
      cardMask: extra?.cardMask,
    }])
    setPaid(true)
  }

  const handleSplitSubmit = async () => {
    if (!isValid) return
    await record.mutateAsync(rows.map((r) => ({
      method: r.method,
      amount: toNum(r.amount),
      terminalRef: r.terminalRef?.trim() || undefined,
      cardMask: r.cardMask?.trim() || undefined,
    })))
    setPaid(true)
  }

  const updateRow = (idx: number, field: Partial<PaymentRow>) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...field } : r)))
  }

  const handleOpenChange = (v: boolean) => {
    if (!v) onClose()
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-w-sm">
        <AlertDialogHeader>
          <AlertDialogTitle>دریافت پرداخت — فاکتور #{invoice.number}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-1 text-sm">
              {hasSponsor && (
                <div className="flex justify-between text-muted-foreground">
                  <span>تخفیف فروشگاهی</span>
                  <span className="font-mono text-success">{formatToman(invoice.discountAmount)}</span>
                </div>
              )}
              {hasSponsor && (
                <div className="flex justify-between text-muted-foreground">
                  <span>سهم شرکت پشتیبان</span>
                  <span className="font-mono text-success">{formatToman(invoice.sponsorAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-foreground">
                <span>سهم مشتری (مبلغ دریافتی)</span>
                <span className="font-mono">{formatToman(customerAmount)}</span>
              </div>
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
                      onClick={() => (m === 'CASH' ? handleSingleMethod('CASH') : setSingleMethod(m))}
                    >
                      {METHOD_LABEL[m]}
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
                      className="flex-1"
                      placeholder="مبلغ"
                      value={row.amount}
                      onChange={(e) => updateRow(idx, { amount: e.target.value })}
                    />
                  </div>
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
                <span className="font-mono">{formatToman(remaining)}</span>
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
                  disabled={!isValid || record.isPending}
                  onClick={handleSplitSubmit}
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
