'use client'

import { useState, useMemo } from 'react'
import { Button, Card, Input, Badge } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { computeReturnSplit } from '@/lib/returns/compute-return-split'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { useCreateReturn, useInvoiceDetail, useInvoiceSearch, type InvoiceDetail, type SalesReturnRow } from '../hooks/use-returns'

function getReturnedQty(invoice: InvoiceDetail, invoiceItemId: string): number {
  if (!invoice.salesReturns) return 0
  return invoice.salesReturns
    .filter((r) => r.status === 'CONFIRMED')
    .flatMap((r) => r.items)
    .filter((i) => i.invoiceItemId === invoiceItemId)
    .reduce((sum, i) => sum + i.qty, 0)
}

function getPrevTotals(invoice: InvoiceDetail) {
  const confirmed = (invoice.salesReturns ?? []).filter((r) => r.status === 'CONFIRMED')
  return {
    refundCustomer: confirmed.reduce((s, r) => s + r.refundCustomer, 0),
    refundSponsor: confirmed.reduce((s, r) => s + r.refundSponsor, 0),
    reversedDiscount: confirmed.reduce((s, r) => s + r.reversedDiscount, 0),
    eligibleAmount: confirmed.reduce((s, r) => s + r.eligibleAmount, 0),
  }
}

interface ReturnFormProps {
  onSuccess?: () => void
}

export function ReturnForm({ onSuccess }: ReturnFormProps) {
  const { formatMoney: fmt } = useMoney()
  // کارت ۲۱ (Q35=الف): نشانگر پارتی فقط وقتی featureTracing روشن است نمایش داده می‌شود
  const { settings } = useStoreSettings()
  const featureTracing = settings.featureTracing
  const [invoiceSearch, setInvoiceSearch] = useState('')
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null)
  const [qtys, setQtys] = useState<Record<string, number>>({})
  const [reason, setReason] = useState('')

  const searchQuery = useInvoiceSearch({ page: 1, limit: 10, status: 'CONFIRMED' })
  const invoiceDetail = useInvoiceDetail(selectedInvoiceId)
  const createReturn = useCreateReturn()

  const filteredInvoices = useMemo(() => {
    const items = searchQuery.data?.data?.items ?? []
    if (!invoiceSearch.trim()) return items.slice(0, 8)
    const q = invoiceSearch.trim()
    return items.filter(
      (inv) =>
        inv.number.includes(q) ||
        (inv.customerName ?? '').includes(q),
    ).slice(0, 8)
  }, [searchQuery.data, invoiceSearch])

  const invoice = invoiceDetail.data?.data ?? null

  // اقلام قابل‌برگشت (با کسر برگشتی‌های قبلی)
  const returnableItems = useMemo(() => {
    if (!invoice) return []
    return invoice.items
      .map((item) => {
        const returned = getReturnedQty(invoice, item.id)
        const available = item.qty - returned
        return { ...item, returned, available }
      })
      .filter((item) => item.available > 0)
  }, [invoice])

  const selectedItems = useMemo(() => {
    return returnableItems
      .map((item) => ({ ...item, returnQty: qtys[item.id] ?? 0 }))
      .filter((item) => item.returnQty > 0)
  }, [returnableItems, qtys])

  const returnLineTotal = selectedItems.reduce((s, i) => s + i.unitPrice * i.returnQty, 0)

  const split = useMemo(() => {
    if (!invoice || returnLineTotal === 0) return null
    const prevTotals = getPrevTotals(invoice)
    const isExhausting = invoice.items.every((invItem) => {
      const alreadyRet = getReturnedQty(invoice, invItem.id)
      const thisRet = qtys[invItem.id] ?? 0
      return alreadyRet + thisRet >= invItem.qty
    })
    // پیوست ۱ بند ۱-۲: تخفیف هر ردیف برگشتی، به همان نسبت qty از discountAmount قلم اصلی
    const returnItems = selectedItems.map((item) => ({
      lineTotal: item.unitPrice * item.returnQty,
      discountAmount: Math.round((item.discountAmount * item.returnQty) / item.qty),
    }))
    return computeReturnSplit(
      returnItems,
      { total: invoice.total, customerAmount: invoice.customerAmount, sponsorAmount: invoice.sponsorAmount, discountAmount: invoice.discountAmount, eligibleAmount: invoice.eligibleAmount },
      prevTotals,
      isExhausting,
    )
  }, [invoice, returnLineTotal, qtys])

  const handleConfirm = async () => {
    if (!invoice || selectedItems.length === 0) return
    await createReturn.mutateAsync({
      invoiceId: invoice.id,
      reason: reason.trim() || undefined,
      items: selectedItems.map((i) => ({ invoiceItemId: i.id, qty: i.returnQty })),
    })
    setSelectedInvoiceId(null)
    setQtys({})
    setReason('')
    onSuccess?.()
  }

  return (
    <div className="space-y-4">
      {/* جستجوی فاکتور */}
      <Card className="p-4 space-y-3">
        <p className="text-sm font-medium">شمارهٔ فاکتور یا نام مشتری</p>
        <Input
          value={invoiceSearch}
          onChange={(e) => { setInvoiceSearch(e.target.value); setSelectedInvoiceId(null) }}
          placeholder="جستجو..."
          className="max-w-xs"
        />
        {!selectedInvoiceId && filteredInvoices.length > 0 && (
          <div className="border rounded-md divide-y max-h-48 overflow-y-auto">
            {filteredInvoices.map((inv) => (
              <button
                key={inv.id}
                type="button"
                className="w-full text-start px-3 py-2 text-sm hover:bg-accent"
                onClick={() => { setSelectedInvoiceId(inv.id); setQtys({}); setReason('') }}
              >
                <span className="font-mono font-semibold">#{inv.number}</span>
                {inv.customerName && <span className="ms-2 text-muted-foreground">{inv.customerName}</span>}
                <span className="ms-auto float-end text-muted-foreground">{fmt(inv.total)}</span>
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* هشدار امضای مشتری */}
      {invoice?.beneficiaryId && (
        <Card className="p-3 border-warning bg-warning/5">
          <div className="flex gap-2 text-sm text-warning-foreground">
            <KeenIcon icon="information" className="size-4 shrink-0 mt-0.5" />
            <span>
              این فاکتور از طرح شرکت پشتیبان استفاده کرده. <strong>فرم امضای مشتری باید اصلاح یا باطل شود</strong> (فاز ۳ بند امضا).
            </span>
          </div>
        </Card>
      )}

      {/* اقلام قابل‌برگشت */}
      {invoice && (
        <Card className="p-4 space-y-3">
          <p className="text-sm font-medium">انتخاب اقلام برگشتی</p>
          {returnableItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">تمام اقلام این فاکتور قبلاً برگشت خورده‌اند.</p>
          ) : (
            <>
              {/* نمای دسکتاپ — جدول */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="pb-2 text-start font-medium">کالا</th>
                      {featureTracing && <th className="pb-2 text-center font-medium">پارتی/سریال</th>}
                      <th className="pb-2 text-center font-medium">فروخته‌شده</th>
                      <th className="pb-2 text-center font-medium">قبلاً برگشتی</th>
                      <th className="pb-2 text-center font-medium">قابل‌برگشت</th>
                      <th className="pb-2 text-center font-medium">تعداد برگشتی</th>
                      <th className="pb-2 text-end font-medium">مبلغ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {returnableItems.map((item) => {
                      const q = qtys[item.id] ?? 0
                      return (
                        <tr key={item.id}>
                          <td className="py-2">{item.productName}</td>
                          {featureTracing && (
                            <td className="py-2 text-center">
                              {item.batchId ? (
                                <Badge variant="outline" className="text-xs font-mono">پارتی</Badge>
                              ) : (
                                <span className="text-muted-foreground text-xs">—</span>
                              )}
                            </td>
                          )}
                          <td className="py-2 text-center">{item.qty}</td>
                          <td className="py-2 text-center">{item.returned}</td>
                          <td className="py-2 text-center">{item.available}</td>
                          <td className="py-2 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                className="w-6 h-6 rounded border text-muted-foreground hover:bg-accent disabled:opacity-30"
                                disabled={q <= 0}
                                onClick={() => setQtys((p) => ({ ...p, [item.id]: Math.max(0, (p[item.id] ?? 0) - 1) }))}
                              >−</button>
                              <span className="w-8 text-center tabular-nums">{q}</span>
                              <button
                                type="button"
                                className="w-6 h-6 rounded border text-muted-foreground hover:bg-accent disabled:opacity-30"
                                disabled={q >= item.available}
                                onClick={() => setQtys((p) => ({ ...p, [item.id]: Math.min(item.available, (p[item.id] ?? 0) + 1) }))}
                              >+</button>
                            </div>
                          </td>
                          <td className="py-2 text-end font-mono">{q > 0 ? fmt(item.unitPrice * q) : '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* نمای موبایل — کارت */}
              <div className="md:hidden space-y-2">
                {returnableItems.map((item) => {
                  const q = qtys[item.id] ?? 0
                  return (
                    <div key={item.id} className="border rounded-md p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{item.productName}</p>
                        {featureTracing && item.batchId && (
                          <Badge variant="outline" className="text-xs font-mono">پارتی</Badge>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>قابل‌برگشت: {item.available}</span>
                        <span>{q > 0 ? fmt(item.unitPrice * q) : ''}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" className="w-8 h-8 rounded border hover:bg-accent disabled:opacity-30" disabled={q <= 0} onClick={() => setQtys((p) => ({ ...p, [item.id]: Math.max(0, (p[item.id] ?? 0) - 1) }))} >−</button>
                        <span className="w-8 text-center tabular-nums text-sm">{q}</span>
                        <button type="button" className="w-8 h-8 rounded border hover:bg-accent disabled:opacity-30" disabled={q >= item.available} onClick={() => setQtys((p) => ({ ...p, [item.id]: Math.min(item.available, (p[item.id] ?? 0) + 1) }))} >+</button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </Card>
      )}

      {/* پیش‌نمایش سهم‌ها */}
      {split && (
        <Card className="p-4 space-y-2">
          <p className="text-sm font-medium">سهم‌های برگشتی</p>
          <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
            <span className="text-muted-foreground">مبلغ کل برگشتی</span>
            <span className="font-mono text-end">{fmt(split.totalAmount)}</span>
            <span className="text-muted-foreground">برگشت به مشتری</span>
            <span className="font-mono text-end">{fmt(split.refundCustomer)}</span>
            <span className="text-muted-foreground">برگشت به شرکت پشتیبان</span>
            <span className="font-mono text-end">{fmt(split.refundSponsor)}</span>
            <span className="text-muted-foreground">تخفیف برگشت‌خورده</span>
            <span className="font-mono text-end">{fmt(split.reversedDiscount)}</span>
          </div>
          <div className="pt-2 border-t">
            <label className="text-sm text-muted-foreground block mb-1">دلیل مرجوعی (اختیاری)</label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثلاً: کالای معیوب"
              className="max-w-xs"
            />
          </div>
          <Button
            variant="primary"
            className="mt-2"
            disabled={createReturn.isPending || selectedItems.length === 0}
            onClick={handleConfirm}
          >
            {createReturn.isPending ? 'در حال ثبت...' : 'تأیید مرجوعی'}
          </Button>
        </Card>
      )}
    </div>
  )
}
