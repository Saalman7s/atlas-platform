// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory (الگوی هدر container-fluid)
//       + vendor/metronic/.../store-client/checkout/order-summary/content.tsx (چیدمان ۲ ستونه:
//         اقلام xl:col-span-2 + جمع فاکتور xl:col-span-1، دقیقاً همان grid-cols-1 xl:grid-cols-3)
//       + vendor/metronic/.../store-client/components/sheets/cart-sheet.tsx (باکس آیکون کالا)
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Button, Card, Container, KeenIcon } from '@atlas/ui'
import { computeCartTotals } from '@/lib/pricing/compute-cart-totals'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { BarcodeScannerInput } from './components/barcode-scanner-input'
import { CartTable } from './components/cart-table'
import { PosTotals } from './components/pos-totals'
import { SponsorPanel } from './components/sponsor-panel'
import { PaymentDialog } from './components/payment-dialog'
import { useCart } from './hooks/use-cart'
import { useCreateInvoice, useProductLookup } from './hooks/use-pos'
import { useSponsorSplit } from './hooks/use-sponsor-split'
import { useActiveShift } from './hooks/use-shift'
import { isStaleShift, staleShiftDays } from '@/lib/shift/is-stale-shift'
import type { InvoiceRow, InvoiceStatus } from './types'

export default function PosPage() {
  const { items, addItem, addNoBarcodeItem, setQty, removeItem, clear } = useCart()
  const [scanError, setScanError] = useState<string | null>(null)
  // ⚠️ `undefined` یعنی «هنوز از تنظیمات پر نشده»، که با `null` («فروش عادی» که
  // اپراتور عمداً انتخاب کرده) فرق دارد. بدون این تفکیک، افکتِ زیر هر بار انتخاب
  // دستی اپراتور را با مقدار تنظیمات بازمی‌نوشت.
  const [exhibitionIdOverride, setExhibitionIdOverride] = useState<string | null | undefined>(undefined)
  const [sponsorCompanyId, setSponsorCompanyId] = useState<string | null>(null)
  const [nationalId, setNationalId] = useState('')
  const [manualDiscount, setManualDiscount] = useState('')
  const [paymentInvoice, setPaymentInvoice] = useState<InvoiceRow | null>(null)
  // هر بار زیاد شود فوکوس به فیلد بارکد برمی‌گردد — بعد از هر اسکن و بعد از بستن دیالوگ پرداخت
  const [refocusKey, setRefocusKey] = useState(0)
  const refocusBarcode = () => setRefocusKey((k) => k + 1)

  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role ?? ''
  // فاز ۶ (users-and-permissions): «اپراتور نتواند قیمت را تغییر دهد» — تخفیف دستی روی
  // کل فاکتور عملاً تغییر قیمت است، پس فقط مدیر می‌بیندش.
  const canApplyManualDiscount = role === 'ADMIN' || role === 'SUPER_ADMIN'

  const { settings } = useStoreSettings()

  // دورهٔ جاری فروش از تنظیمات فروشگاه می‌آید — اپراتور دیگر لازم نیست سر هر فاکتور
  // نمایشگاه را انتخاب کند. انتخاب دستی (اگر انجام شود) بر تنظیمات اولویت دارد و تا
  // پایان همان فاکتور می‌ماند؛ `clearAfterInvoice` دوباره به تنظیمات برش می‌گرداند.
  const exhibitionId =
    exhibitionIdOverride !== undefined ? exhibitionIdOverride : settings.activeExhibitionId

  const lookup = useProductLookup()
  const createInvoice = useCreateInvoice()
  const { data: shiftData, isLoading: shiftLoading } = useActiveShift()
  const activeShift = shiftData?.data ?? null
  const noShift = !shiftLoading && !activeShift
  // ⚠️ شیفتی که از روز قبل باز مانده. فروش این‌جا **متوقف نمی‌شود** — سر صندوق
  // شلوغ، قفل‌کردن فروش بدتر از ثبت در شیفت اشتباه است — ولی صریحاً هشدار می‌دهد،
  // چون تا امروز بی‌صدا اتفاق می‌افتاد.
  const staleShift = activeShift ? isStaleShift(activeShift.openedAt) : false

  const manualDiscountValue = canApplyManualDiscount ? parseInt(manualDiscount || '0', 10) || 0 : 0
  const totals = useMemo(() => computeCartTotals(items, manualDiscountValue), [items, manualDiscountValue])

  const split = useSponsorSplit({
    enabled: settings.featureSponsor,
    exhibitionId,
    sponsorCompanyId,
    nationalId,
    totals,
  })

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

  const resetSale = () => {
    clear()
    setNationalId('')
    setManualDiscount('')
    // انتخاب دستی نمایشگاه فقط برای همان فاکتور بود؛ فاکتور بعدی دوباره از دورهٔ
    // جاریِ تنظیمات پیروی می‌کند تا یک استثنای موردی به‌اشتباه چسبنده نشود.
    setExhibitionIdOverride(undefined)
    refocusBarcode()
  }

  const submit = async (status: Extract<InvoiceStatus, 'DRAFT' | 'CONFIRMED'>) => {
    if (items.length === 0) return
    const res = await createInvoice.mutateAsync({
      status,
      items: items.map((i) => ({ productId: i.productId, qty: i.qty, barcodeScanned: i.barcodeScanned })),
      discount: manualDiscountValue,
      exhibitionId: settings.featureExhibition ? exhibitionId : null,
      sponsorCompanyId: settings.featureSponsor ? sponsorCompanyId : null,
      nationalId: settings.featureSponsor ? nationalId.trim() || null : null,
    })
    resetSale()
    // پس از ثبت فاکتور تأییدشده، دیالوگ پرداخت باز می‌شود
    if (status === 'CONFIRMED') {
      setPaymentInvoice(res.data)
    }
  }

  const busy = createInvoice.isPending
  const canSubmit = items.length > 0 && !busy && !noShift
  // پنل پشتیبان فقط وقتی معنی دارد که یکی از دو ماژولش روشن باشد
  const showSponsorPanel = settings.featureSponsor || settings.featureExhibition

  return (
    <>
      <Container width="fluid" className="space-y-5 lg:space-y-9">
        <div className="flex items-center flex-wrap gap-2.5 justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-bold text-foreground">فروش</h1>
            <span className="text-sm text-muted-foreground">بارکد را با دستگاه اسکن کنید یا تایپ و Enter بزنید</span>
          </div>
          {items.length > 0 && (
            <Button variant="outline" size="sm" onClick={resetSale} disabled={busy}>
              <KeenIcon icon="trash" className="me-1.5 size-3.5" />
              خالی کردن سبد
            </Button>
          )}
        </div>

        {/* شیفت از روز قبل باز مانده — فروش امروز به آن ثبت می‌شود */}
        {staleShift && activeShift && (
          <Card
            className="mb-4 p-4 flex items-center justify-between border-warning/40 bg-warning/5"
            data-testid="pos-stale-shift"
          >
            <div className="flex items-start gap-2 text-warning text-sm font-medium">
              <KeenIcon icon="information-2" className="size-4 shrink-0 mt-0.5" />
              <span>
                شیفت باز شما از {new Date(activeShift.openedAt).toLocaleDateString('fa-IR', { dateStyle: 'full' })} است
                {staleShiftDays(activeShift.openedAt) > 0 &&
                  ` (${staleShiftDays(activeShift.openedAt).toLocaleString('fa-IR')} روز پیش)`}
                .
                <span className="mt-1 block text-xs font-normal">
                  فروش‌های امروز به همین شیفت ثبت می‌شود. برای درست درآمدن شمارش کشو، آن را
                  ببندید و شیفت امروز را باز کنید.
                </span>
              </span>
            </div>
            <Link href="/shifts">
              <Button variant="outline" size="sm">بستن شیفت</Button>
            </Link>
          </Card>
        )}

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

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-9">
          {/* اقلام — ستون بزرگ‌تر، مثل Metronic order-summary */}
          <div className="xl:col-span-2 space-y-5">
            <Card className="p-4">
              <BarcodeScannerInput
                onScan={handleScan}
                onSelectProduct={addNoBarcodeItem}
                disabled={noShift}
                pending={lookup.isPending}
                errorMessage={scanError}
                refocusKey={refocusKey}
              />
            </Card>

            <CartTable items={items} onQtyChange={setQty} onRemove={removeItem} />

            <div className="flex justify-end items-center flex-wrap gap-3">
              <Button variant="outline" disabled={!canSubmit} onClick={() => submit('DRAFT')}>
                ثبت پیش‌فاکتور
              </Button>
              <Button variant="primary" disabled={!canSubmit} onClick={() => submit('CONFIRMED')}>
                <KeenIcon icon="check" className="me-2 size-4" />
                {busy ? 'در حال ثبت...' : 'ثبت فاکتور'}
              </Button>
            </div>
          </div>

          {/* جمع فاکتور — نوار کناری، مثل Order.tsx در Metronic */}
          <div className="xl:col-span-1">
            <div className="space-y-5 xl:sticky xl:top-(--header-height)">
              <PosTotals
                totals={totals}
                sponsorAmount={split.sponsorAmount}
                sponsorLabel={split.selected?.sponsorCompanyName ?? null}
                canApplyManualDiscount={canApplyManualDiscount}
                manualDiscountInput={manualDiscount}
                onManualDiscountChange={setManualDiscount}
              />

              {showSponsorPanel && (
                <SponsorPanel
                  totals={totals}
                  split={split}
                  showExhibitionPicker={settings.featureExhibition}
                  exhibitionId={exhibitionId}
                  onExhibitionChange={setExhibitionIdOverride}
                  sponsorCompanyId={sponsorCompanyId}
                  onSponsorCompanyChange={setSponsorCompanyId}
                  nationalId={nationalId}
                  onNationalIdChange={setNationalId}
                />
              )}
            </div>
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
