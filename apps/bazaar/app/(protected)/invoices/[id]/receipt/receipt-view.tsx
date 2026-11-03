// Source: apps/bazaar/app/(protected)/barcode-assign/print/page.tsx (الگوی اسکلت چاپ)
'use client'

import { useSyncExternalStore } from 'react'
import { Button, KeenIcon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { RECEIPT_TEMPLATES, type ReceiptTemplateId } from '@/lib/receipt/templates'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { ReceiptContent } from './receipt-content'
import { useReceiptInvoice } from './use-receipt-invoice'

const STORAGE_KEY = 'bazaar:receipt-template'
const TEMPLATE_IDS = Object.keys(RECEIPT_TEMPLATES) as ReceiptTemplateId[]
const DEFAULT_TEMPLATE_ID: ReceiptTemplateId = 'thermal-8in'

interface Props {
  invoiceId: string
}

// قالب انتخاب‌شده در localStorage می‌ماند (اپراتور هر بار همان چاپگر را دارد). عمداً با
// useSyncExternalStore خوانده می‌شود نه useEffect+setState: نسخهٔ قبلی داخل افکت
// setState می‌زد که یک رندر آبشاری اضافه می‌ساخت — روی صفحهٔ چاپ یعنی یک پرش دیداری
// از قالب پیش‌فرض به قالب ذخیره‌شده.
const templateStore = {
  subscribe(onChange: () => void) {
    window.addEventListener('storage', onChange)
    return () => window.removeEventListener('storage', onChange)
  },
  getSnapshot(): ReceiptTemplateId {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved && TEMPLATE_IDS.includes(saved as ReceiptTemplateId)
      ? (saved as ReceiptTemplateId)
      : DEFAULT_TEMPLATE_ID
  },
  getServerSnapshot(): ReceiptTemplateId {
    return DEFAULT_TEMPLATE_ID
  },
}

export function ReceiptView({ invoiceId }: Props) {
  const templateId = useSyncExternalStore(
    templateStore.subscribe,
    templateStore.getSnapshot,
    templateStore.getServerSnapshot,
  )
  const { data, isLoading, error } = useReceiptInvoice(invoiceId)
  // ⚠️ `settings` از provider کلاینتی می‌آید، نه از سرور — و واحدِ مبلغِ فیش از همین
  // می‌آید (`resolveMoneyDisplay(settings, 'PRINT')` در ReceiptContent). تا نرسیدنش
  // پیش‌فرضِ ریال برمی‌گردد، یعنی فیشی که با ضربِ دکمهٔ «چاپ» در همان لحظه با واحدِ
  // اشتباه از چاپگر بیرون می‌آید. پس فیش مثل خودِ فاکتور منتظرِ تنظیمات می‌ماند.
  const { settings, isLoading: isSettingsLoading } = useStoreSettings()

  const handleTemplateChange = (value: string) => {
    const id = value as ReceiptTemplateId
    window.localStorage.setItem(STORAGE_KEY, id)
    // useSyncExternalStore فقط به رویداد `storage` گوش می‌دهد که در همین تب شلیک نمی‌شود،
    // پس خودمان یکی می‌سازیم
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: id }))
  }

  const template = RECEIPT_TEMPLATES[templateId]

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          ${template.pageCss}
          .print-hidden { display: none !important; }
          header, nav, aside, footer { display: none !important; }
          .sidebar, .sidebar-header { display: none !important; }
          .wrapper, body, main { margin: 0 !important; padding: 0 !important; }
        }
      `,
        }}
      />

      <div className="print-hidden flex flex-wrap items-center justify-between gap-3 p-4">
        <h1 className="text-lg font-semibold text-foreground">چاپ فیش</h1>
        <div className="flex items-center gap-2">
          <Select value={templateId} onValueChange={handleTemplateChange}>
            <SelectTrigger className="w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TEMPLATE_IDS.map((id) => (
                <SelectItem key={id} value={id}>
                  {RECEIPT_TEMPLATES[id].label}
                  {RECEIPT_TEMPLATES[id].status === 'placeholder' ? ' — پیش‌نویس' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="primary" onClick={() => window.print()} disabled={isLoading || isSettingsLoading || !data}>
            <KeenIcon icon="printer" className="me-2 size-4" />
            چاپ
          </Button>
        </div>
      </div>

      <div className="p-4 print:p-0">
        {isLoading || isSettingsLoading ? (
          <p className="print-hidden text-sm text-muted-foreground">در حال بارگذاری...</p>
        ) : error || !data ? (
          <p className="print-hidden text-sm text-destructive">
            {error instanceof Error ? error.message : 'فاکتور یافت نشد.'}
          </p>
        ) : (
          <ReceiptContent invoice={data} settings={settings} columnWidthMm={template.columnWidthMm} />
        )}
      </div>
    </>
  )
}
