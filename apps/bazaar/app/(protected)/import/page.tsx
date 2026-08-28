// Source: apps/bazaar/app/products/page.tsx (Container + Toolbar)
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Badge, Button, Card, Container, KeenIcon, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { UploadForm } from './components/upload-form'
import { PreviewTable } from './components/preview-table'
import { useConfirmImportBatch, useParsePdfInvoice } from './hooks/use-import'
import type { ImportBatchCurrency, ImportBatchDetail } from './types'

export default function ImportPage() {
  const [batch, setBatch] = useState<ImportBatchDetail | null>(null)
  // قیمت‌های اصلاح‌شدهٔ کاربر در پیش‌نمایش، کلید rowId — بند الف-۲ فاز ۳
  const [priceOverrides, setPriceOverrides] = useState<Record<string, number>>({})
  const parseMutation = useParsePdfInvoice()
  const confirmMutation = useConfirmImportBatch()

  async function handleUpload(file: File, supplierName: string, categoryId: string, currency: ImportBatchCurrency) {
    const res = await parseMutation.mutateAsync({ file, supplierName, categoryId, currency })
    setBatch(res.data.batch)
    setPriceOverrides({})
  }

  function handlePriceChange(rowId: string, value: number | null) {
    setPriceOverrides((prev) => {
      const next = { ...prev }
      if (value == null) delete next[rowId]
      else next[rowId] = value
      return next
    })
  }

  async function handleConfirm() {
    if (!batch) return
    // برای هر ردیف که کاربر دست نزده، آخرین پیشنهاد پیش‌نمایش هم فرستاده می‌شود تا سرور
    // چیزی را دوباره حدس نزند مگر همان‌جایی که خودش لازم است (fallback نهایی سمت سرور است)
    const prices: Record<string, number> = { ...priceOverrides }
    for (const item of batch.items) {
      if (!(item.id in prices) && item.sellPricePreview != null) prices[item.id] = item.sellPricePreview
    }
    const res = await confirmMutation.mutateAsync({ batchId: batch.id, prices })
    setBatch(res.data)
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>ورود از فاکتور</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              فاکتور PDF فروشنده را آپلود کنید — پیش از هرگونه ثبت در دیتابیس پیش‌نمایش نشان داده می‌شود
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-4">
          {!batch || batch.status === 'CONFIRMED' ? (
            <Card className="p-4">
              <UploadForm onSubmit={handleUpload} isSubmitting={parseMutation.isPending} />
            </Card>
          ) : null}

          {batch && (
            <Card className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-foreground">{batch.fileName}</p>
                  <p className="text-xs text-muted-foreground">
                    فروشنده: {batch.supplier.name} · دسته‌بندی: {batch.category.name}
                    {batch.invoiceDate && ` · تاریخ فاکتور: ${batch.invoiceDate}`}
                    {' · '}
                    {toJalali(batch.uploadedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="success" appearance="light" size="sm">{batch.newCount} جدید</Badge>
                  <Badge variant="info" appearance="light" size="sm">{batch.duplicateCount} تکراری</Badge>
                  {batch.problemCount > 0 && (
                    <Badge variant="destructive" appearance="light" size="sm">{batch.problemCount} مشکل‌دار</Badge>
                  )}
                </div>
              </div>

              {batch.status === 'PENDING' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="primary" disabled={confirmMutation.isPending} onClick={handleConfirm}>
                    <KeenIcon icon="check" className="me-2 size-4" />
                    {confirmMutation.isPending ? 'در حال اعمال...' : 'تأیید و اعمال'}
                  </Button>
                  <Button variant="outline" onClick={() => setBatch(null)}>
                    انصراف
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-success/30 bg-success/5 p-3">
                  <KeenIcon icon="check-circle" className="size-4 text-success" />
                  <span className="text-sm text-foreground">این دسته تأیید و اعمال شد.</span>
                  {batch.newCount > 0 && (
                    <Link href="/barcode-assign" className="text-sm text-primary hover:underline">
                      {batch.newCount} کالای جدید در صف بارکدزنی منتظرند →
                    </Link>
                  )}
                </div>
              )}
            </Card>
          )}

          {batch && (
            <PreviewTable
              items={batch.items}
              priceOverrides={priceOverrides}
              onPriceChange={handlePriceChange}
              readOnly={batch.status !== 'PENDING'}
            />
          )}
        </div>
      </Container>
    </>
  )
}
