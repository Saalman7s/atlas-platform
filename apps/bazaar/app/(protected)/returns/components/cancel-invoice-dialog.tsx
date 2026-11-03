'use client'

import { useState } from 'react'
import { Button, Input } from '@atlas/ui'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@atlas/ui'
import { useCancelInvoice, useInvoiceSearch, type InvoiceDetail } from '../hooks/use-returns'
import { useMoney } from '@/hooks/use-money'

interface CancelInvoiceDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
}

export function CancelInvoiceDialog({ open, onOpenChange }: CancelInvoiceDialogProps) {
  const { formatMoney: fmt } = useMoney()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<InvoiceDetail | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const searchQuery = useInvoiceSearch({ page: 1, limit: 10, status: 'CONFIRMED' })
  const cancelInvoice = useCancelInvoice()

  const filtered = (searchQuery.data?.data?.items ?? []).filter((inv) => {
    const q = search.trim()
    if (!q) return true
    return inv.number.includes(q) || (inv.customerName ?? '').includes(q)
  }).slice(0, 6)

  const handleCancel = async () => {
    if (!selected) return
    await cancelInvoice.mutateAsync(selected.id)
    setSelected(null)
    setConfirmOpen(false)
    onOpenChange(false)
  }

  return (
    <>
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>ابطال فاکتور</AlertDialogTitle>
            <AlertDialogDescription>
              فاکتور تأییدشده را بیابید و ابطال کنید. فاکتور حذف نمی‌شود — وضعیت CANCELLED می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3 py-2">
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setSelected(null) }}
              placeholder="شماره یا نام مشتری..."
            />
            {!selected && filtered.length > 0 && (
              <div className="border rounded-md divide-y max-h-40 overflow-y-auto">
                {filtered.map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    className="w-full text-start px-3 py-2 text-sm hover:bg-accent"
                    onClick={() => setSelected(inv)}
                  >
                    <span className="font-mono font-semibold">#{inv.number}</span>
                    {inv.customerName && <span className="ms-2 text-muted-foreground">{inv.customerName}</span>}
                    <span className="ms-auto float-end text-muted-foreground">{fmt(inv.total)}</span>
                  </button>
                ))}
              </div>
            )}
            {selected && (
              <div className="border rounded-md p-3 text-sm space-y-1 bg-destructive/5 border-destructive/20">
                <p><span className="text-muted-foreground">فاکتور: </span><span className="font-mono font-semibold">#{selected.number}</span></p>
                {selected.customerName && <p><span className="text-muted-foreground">مشتری: </span>{selected.customerName}</p>}
                <p><span className="text-muted-foreground">مبلغ: </span><span className="font-mono">{fmt(selected.total)}</span></p>
                {selected.beneficiaryId && (
                  <p className="text-warning font-medium">⚠️ این فاکتور از طرح شرکت پشتیبان استفاده کرده. پس از ابطال، فرم امضای مشتری هم باید اصلاح شود.</p>
                )}
              </div>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={!selected || cancelInvoice.isPending}
              onClick={() => setConfirmOpen(true)}
            >
              ابطال فاکتور
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* تأیید نهایی */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأیید ابطال</AlertDialogTitle>
            <AlertDialogDescription>
              آیا مطمئن هستید که می‌خواهید فاکتور <strong>#{selected?.number}</strong> را ابطال کنید؟
              این عملیات برگشت‌پذیر نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <Button variant="destructive" disabled={cancelInvoice.isPending} onClick={handleCancel}>
              {cancelInvoice.isPending ? 'در حال ابطال...' : 'بله، ابطال کن'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
