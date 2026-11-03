// Source: apps/bazaar/app/(protected)/barcode-assign/components/assign-panel.tsx (چیدمان کارت
// + BarcodeScannerInput) + apps/bazaar/app/(protected)/import/components/upload-form.tsx
// (الگوی <input list> برای انتخاب/ساخت تأمین‌کننده با تایپ آزاد)
'use client'

import Link from 'next/link'
import { Badge, Button, Card, Input, KeenIcon, Label } from '@atlas/ui'
import { BarcodeScannerInput } from '../../../pos/components/barcode-scanner-input'
import { useMoney } from '@/hooks/use-money'

interface QuickAddPanelProps {
  scanMessage: string | null
  isLookingUp: boolean
  hasPendingItem: boolean
  isFromKalapix: boolean
  name: string
  onNameChange: (value: string) => void
  brandName: string
  onBrandNameChange: (value: string) => void
  description: string
  price: number | null
  onPriceChange: (value: number | null) => void
  supplierName: string
  onSupplierNameChange: (value: string) => void
  supplierNames: string[]
  isSubmitting: boolean
  canSubmit: boolean
  onScan: (barcode: string) => void
  onSubmit: () => void
  onCancel: () => void
}

export function QuickAddPanel({
  scanMessage,
  isLookingUp,
  hasPendingItem,
  isFromKalapix,
  name,
  onNameChange,
  brandName,
  onBrandNameChange,
  description,
  price,
  onPriceChange,
  supplierName,
  onSupplierNameChange,
  supplierNames,
  isSubmitting,
  canSubmit,
  onScan,
  onSubmit,
  onCancel,
}: QuickAddPanelProps) {
  const { parseMoneyInput, unitLabel, rialEquivalentHint } = useMoney()
  return (
    <Card className="p-4 space-y-4">
      {/* errorMessage هم پیام را نشان می‌دهد هم فوکوس را بعد از دریافت پاسخ به ورودی برمی‌گرداند
          (بند ۳ سند، مرحلهٔ ۶) — لینک زیر فقط مکمل آن است، پیام را تکرار نمی‌کند */}
      <BarcodeScannerInput onScan={onScan} disabled={isLookingUp || hasPendingItem} errorMessage={scanMessage} />

      {scanMessage && (
        <Link href="/products" className="block text-xs font-medium text-primary hover:underline">
          رفتن به فهرست کالاها برای ویرایش
        </Link>
      )}

      {hasPendingItem && (
        <div className="space-y-4 border-t border-border pt-3">
          {isFromKalapix && (
            <Badge variant="success" appearance="light" size="sm">
              <KeenIcon icon="check-circle" className="me-1 size-3.5" />
              نام و برند از کالاپیکس آمد
            </Badge>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="qa-name">
              نام کالا <span className="text-destructive">*</span>
            </Label>
            <Input
              id="qa-name"
              autoFocus={!isFromKalapix}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="نام کالا را تایپ کنید"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qa-brand">برند (اختیاری)</Label>
            <Input id="qa-brand" value={brandName} onChange={(e) => onBrandNameChange(e.target.value)} />
          </div>

          {description && (
            <p className="rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">{description}</p>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="qa-price">
                قیمت فروش ({unitLabel}) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="qa-price"
                dir="ltr"
                inputMode="numeric"
                value={price === null ? '' : price.toLocaleString('en-US')}
                onChange={(e) => onPriceChange(parseMoneyInput(e.target.value))}
              />
              {/* OQ-9 = ب: معادل ریالی زیر فیلد — فقط در حالت تومان */}
              {rialEquivalentHint(price) && (
                <p className="text-xs text-muted-foreground">{rialEquivalentHint(price)}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qa-supplier">
                تأمین‌کننده <span className="text-destructive">*</span>
              </Label>
              <Input
                id="qa-supplier"
                list="qa-suppliers-list"
                placeholder="انتخاب یا تایپ نام تأمین‌کننده"
                value={supplierName}
                onChange={(e) => onSupplierNameChange(e.target.value)}
              />
              <datalist id="qa-suppliers-list">
                {supplierNames.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button variant="primary" disabled={!canSubmit || isSubmitting} onClick={onSubmit}>
              {isSubmitting ? 'در حال ثبت...' : 'ثبت و بارکد بعدی'}
            </Button>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              انصراف
            </Button>
          </div>
        </div>
      )}

      {!hasPendingItem && !scanMessage && (
        <p className="text-sm text-muted-foreground border-t border-border pt-3">
          بارکد کالای هایپرمارکت را اسکن کنید
        </p>
      )}
    </Card>
  )
}
