// Source: apps/bazaar/app/products/page.tsx (Container + Toolbar)
'use client'

import { useState } from 'react'
import { Button, Card, Container, KeenIcon, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { formatToman } from '../products/lib/format'
import { BarcodeScannerInput } from './components/barcode-scanner-input'
import { CartTable } from './components/cart-table'
import { NoBarcodeSearch } from './components/no-barcode-search'
import { SponsorPanel } from './components/sponsor-panel'
import { useCart } from './hooks/use-cart'
import { useCreateInvoice, useProductLookup } from './hooks/use-pos'
import type { InvoiceStatus } from './types'

export default function PosPage() {
  const { items, addItem, addNoBarcodeItem, setQty, removeItem, clear, total } = useCart()
  const [scanError, setScanError] = useState<string | null>(null)
  const [exhibitionId, setExhibitionId] = useState<string | null>(null)
  const [sponsorCompanyId, setSponsorCompanyId] = useState<string | null>(null)
  const [nationalId, setNationalId] = useState('')
  const lookup = useProductLookup()
  const createInvoice = useCreateInvoice()

  const handleScan = async (barcode: string) => {
    try {
      const res = await lookup.mutateAsync(barcode)
      addItem(res.data)
      setScanError(null)
    } catch (err) {
      setScanError(err instanceof Error ? err.message : `محصولی با بارکد «${barcode}» یافت نشد`)
    }
  }

  const submit = async (status: Extract<InvoiceStatus, 'DRAFT' | 'CONFIRMED'>) => {
    if (items.length === 0) return
    await createInvoice.mutateAsync({
      status,
      items: items.map((i) => ({ productId: i.productId, qty: i.qty, barcodeScanned: i.barcodeScanned })),
      exhibitionId,
      sponsorCompanyId,
      nationalId: nationalId.trim() || null,
    })
    clear()
    setNationalId('')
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
        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <BarcodeScannerInput onScan={handleScan} disabled={lookup.isPending} errorMessage={scanError} />
            <NoBarcodeSearch onSelect={addNoBarcodeItem} />
          </Card>

          <CartTable items={items} onQtyChange={setQty} onRemove={removeItem} />

          <Card className="p-4 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">جمع کل</span>
            <span className="text-lg font-mono font-semibold">{formatToman(total)}</span>
          </Card>

          <SponsorPanel
            cartTotal={total}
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
              disabled={items.length === 0 || createInvoice.isPending}
              onClick={() => submit('DRAFT')}
            >
              ثبت پیش‌فاکتور
            </Button>
            <Button
              variant="primary"
              disabled={items.length === 0 || createInvoice.isPending}
              onClick={() => submit('CONFIRMED')}
            >
              <KeenIcon icon="check" className="me-2 size-4" />
              ثبت فاکتور
            </Button>
          </div>
        </div>
      </Container>
    </>
  )
}
