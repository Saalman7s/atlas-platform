// Source: apps/mizban/app/dashboard/deposits/[id]/print/page.tsx (الگوی CSS چاپ)
// چاپی — طبق سند فاز ۱۶ (§۴) فقط Container/Toolbar استاندارد شود، نه کپی از Metronic
'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button, Container, KeenIcon, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { useLabels } from '../hooks/use-barcode-assign'
import { BarcodeSvg } from '../components/barcode-svg'

export default function PrintLabelsPage() {
  return (
    <Suspense fallback={null}>
      <PrintLabelsContent />
    </Suspense>
  )
}

function PrintLabelsContent() {
  const searchParams = useSearchParams()
  const ids = (searchParams.get('ids') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const { data, isLoading } = useLabels(ids)
  const products = data?.data ?? []
  // 🔴 سطح `'PRINT'` — برگهٔ چاپ لیبل یکی از همان دو سطح چاپیِ کل برنامه است
  // (OQ-5 = الف؛ دیگری فیش فروش). پیش‌فرض `'SCREEN'` این‌جا یعنی تنظیم «فقط
  // فاکتور و پرینت» بی‌صدا کار نکند.
  const { formatMoney: fmt } = useMoney('PRINT')
  // ⚠️ این صفحه کلاینتی است و StoreSettings از provider می‌آید، نه به‌عنوان prop از
  // سرور. تا نرسیدن تنظیمات، `useMoney` واحد پیش‌فرض (ریال) را می‌دهد — اگر اپراتور
  // همان لحظه «چاپ» بزند، برگه با واحد اشتباه از چاپگر بیرون می‌آید. پس مثل خودِ
  // برچسب‌ها منتظرش می‌مانیم و تا آن وقت دکمهٔ چاپ غیرفعال است.
  const { isLoading: isSettingsLoading } = useStoreSettings()

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page { size: A4; margin: 8mm; }
          .print-hidden { display: none !important; }
          header, nav, aside, footer { display: none !important; }
          .sidebar, .sidebar-header { display: none !important; }
          .wrapper, body, main { margin: 0 !important; padding: 0 !important; }
        }
      `,
        }}
      />

      <div className="print-hidden">
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarTitle>چاپ برچسب</ToolbarTitle>
            </ToolbarHeading>
            <ToolbarActions>
              <Button
                variant="primary"
                onClick={() => window.print()}
                disabled={isLoading || isSettingsLoading}
              >
                <KeenIcon icon="printer" className="me-2 size-4" />
                چاپ
              </Button>
            </ToolbarActions>
          </Toolbar>
        </Container>
      </div>

      {isLoading || isSettingsLoading ? (
        <p className="print-hidden p-4 text-sm text-muted-foreground">در حال بارگذاری...</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 print:p-0 print:gap-2">
          {products.flatMap((product) =>
            product.barcodes.map((barcode) => (
              <div
                key={barcode.id}
                className="flex flex-col items-center justify-center gap-1 rounded-md border border-border p-2 text-center print:border-black"
              >
                <span className="text-xs font-medium text-foreground">{product.name}</span>
                <BarcodeSvg
                  value={barcode.barcode}
                  height={36}
                  format={barcode.kind === 'LOCAL' ? 'EAN13' : 'CODE128'}
                />
                {barcode.kind === 'LOCAL' && (
                  <span className="text-xs font-mono text-muted-foreground" dir="ltr">{product.sku}</span>
                )}
                <span className="text-xs font-mono">{fmt(product.price)}</span>
              </div>
            )),
          )}
        </div>
      )}
    </>
  )
}
