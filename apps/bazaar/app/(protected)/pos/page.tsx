// Source: apps/bazaar/app/products/page.tsx (Container + Toolbar)
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, Card, Container, KeenIcon, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { formatToman } from '../products/lib/format'
import { BarcodeScannerInput } from './components/barcode-scanner-input'
import { CartTable } from './components/cart-table'
import { NoBarcodeSearch } from './components/no-barcode-search'
import { SponsorPanel } from './components/sponsor-panel'
import { PaymentDialog } from './components/payment-dialog'
import { useCart } from './hooks/use-cart'
import { useCreateInvoice, useProductLookup } from './hooks/use-pos'
import { useActiveShift } from './hooks/use-shift'
import type { InvoiceRow, InvoiceStatus } from './types'

export default function PosPage() {
  const { items, addItem, addNoBarcodeItem, setQty, removeItem, clear, total } = useCart()
  const [scanError, setScanError] = useState<string | null>(null)
  const [exhibitionId, setExhibitionId] = useState<string | null>(null)
  const [sponsorCompanyId, setSponsorCompanyId] = useState<string | null>(null)
  const [nationalId, setNationalId] = useState('')
  const [paymentInvoice, setPaymentInvoice] = useState<InvoiceRow | null>(null)
  // هر بار زیاد شود فوکوس به فیلد بارکد برمی‌گردد — بعد از هر اسکن و بعد از بستن دیالوگ پرداخت
  const [refocusKey, setRefocusKey] = useState(0)
  const refocusBarcode = () => setRefocusKey((k) => k + 1)

  const lookup = useProductLookup()
  const createInvoice = useCreateInvoice()
  const { data: shiftData, isLoading: shiftLoading } = useActiveShift()
  const activeShift = shiftData?.data ?? null
  const noShift = !shiftLoading && !activeShift

  const handleScan = async (barcode: string) => {
    try {
      const res = await lookup.mutateAsync(barcode)
      addItem(res.data)
      setScanError(null)
    } catch (err) {
      setScanError(err instanceof Error ? err.message : `محصولی با بارکد «${barcode}» یافت نشد`)
    } finally {
      // چه پیدا شد چه نشد، اپراتور باید بدون کلیک اضافه بتواند کالای بعدی را بزند
      refocusBarcode()
    }
  }

  const submit = async (status: Extract<InvoiceStatus, 'DRAFT' | 'CONFIRMED'>) => {
    if (items.length === 0) return
    const res = await createInvoice.mutateAsync({
      status,
      items: items.map((i) => ({ productId: i.productId, qty: i.qty, barcodeScanned: i.barcodeScanned })),
      exhibitionId,
      sponsorCompanyId,
      nationalId: nationalId.trim() || null,
    })
    clear()
    setNationalId('')
    // پس از ثبت فاکتور تأییدشده، دیالوگ پرداخت باز می‌شود
    if (status === 'CONFIRMED') {
      setPaymentInvoice(res.data)
    }
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>فروش</ToolbarTitle>
            <p className="text-sm text-muted-foreground">بارکد را با دستگاه اسکن کنید یا تایپ و Enter بزنید</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        {/* هشدار نداشتن شیفت باز */}
        {noShift && (
          <Card className="mb-4 p-4 flex items-center justify-between border-warning/40 bg-warning/5">
            <div className="flex items-center gap-2 text-warning text-sm font-medium">
              <KeenIcon icon="information-2" className="size-4 shrink-0" />
              برای ثبت فاکتور باید ابتدا یک شیفت باز کنید.
            </div>
            <Link href="/shifts">
              <Button variant="outline" size="sm">رفتن به شیفت‌ها</Button>
            </Link>
          </Card>
        )}

        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <BarcodeScannerInput
              onScan={handleScan}
              disabled={noShift}
              pending={lookup.isPending}
              errorMessage={scanError}
              refocusKey={refocusKey}
            />
            <NoBarcodeSearch onSelect={addNoBarcodeItem} />
          </Card>

          <CartTable items={items} onQtyChange={setQty} onRemove={removeItem} />

          <Card className="p-4 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">جمع کل</span>
            <span className="text-lg font-mono font-semibold">{formatToman(total)}</span>
          </Card>

          <SponsorPanel
            items={items}
            exhibitionId={exhibitionId}
            onExhibitionChange={setExhibitionId}
            sponsorCompanyId={sponsorCompanyId}
            onSponsorCompanyChange={setSponsorCompanyId}
            nationalId={nationalId}
            onNationalIdChange={setNationalId}
          />

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              disabled={items.length === 0 || createInvoice.isPending || noShift}
              onClick={() => submit('DRAFT')}
            >
              ثبت پیش‌فاکتور
            </Button>
            <Button
              variant="primary"
              disabled={items.length === 0 || createInvoice.isPending || noShift}
              onClick={() => submit('CONFIRMED')}
            >
              <KeenIcon icon="check" className="me-2 size-4" />
              ثبت فاکتور
            </Button>
          </div>
        </div>
      </Container>

      <PaymentDialog
        invoice={paymentInvoice}
        open={Boolean(paymentInvoice)}
        onClose={() => {
          setPaymentInvoice(null)
          refocusBarcode()
        }}
      />
    </>
  )
}
