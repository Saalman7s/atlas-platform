// Source: apps/bazaar/app/(protected)/barcode-assign/print/page.tsx (الگوی اسکلت چاپ)
'use client'

import { useEffect, useState } from 'react'
import { Button, KeenIcon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { RECEIPT_TEMPLATES, type ReceiptTemplateId } from '@/lib/receipt/templates'
import { ReceiptContent } from './receipt-content'
import { useReceiptInvoice } from './use-receipt-invoice'

const STORAGE_KEY = 'bazaar:receipt-template'
const TEMPLATE_IDS = Object.keys(RECEIPT_TEMPLATES) as ReceiptTemplateId[]
const DEFAULT_TEMPLATE_ID: ReceiptTemplateId = 'thermal-8in'

interface Props {
  invoiceId: string
  organizationName: string
}

export function ReceiptView({ invoiceId, organizationName }: Props) {
  const [templateId, setTemplateId] = useState<ReceiptTemplateId>(DEFAULT_TEMPLATE_ID)
  const { data, isLoading, error } = useReceiptInvoice(invoiceId)

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved && TEMPLATE_IDS.includes(saved as ReceiptTemplateId)) {
      setTemplateId(saved as ReceiptTemplateId)
    }
  }, [])

  const handleTemplateChange = (value: string) => {
    const id = value as ReceiptTemplateId
    setTemplateId(id)
    window.localStorage.setItem(STORAGE_KEY, id)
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
          <Button variant="primary" onClick={() => window.print()} disabled={isLoading || !data}>
            <KeenIcon icon="printer" className="me-2 size-4" />
            چاپ
          </Button>
        </div>
      </div>

      <div className="p-4 print:p-0">
        {isLoading ? (
          <p className="print-hidden text-sm text-muted-foreground">در حال بارگذاری...</p>
        ) : error || !data ? (
          <p className="print-hidden text-sm text-destructive">
            {error instanceof Error ? error.message : 'فاکتور یافت نشد.'}
          </p>
        ) : (
          <ReceiptContent invoice={data} organizationName={organizationName} columnWidthMm={template.columnWidthMm} />
        )}
      </div>
    </>
  )
}
