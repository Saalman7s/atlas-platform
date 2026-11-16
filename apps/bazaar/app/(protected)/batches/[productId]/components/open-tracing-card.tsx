// فاز ۲۷ کارت ۲۴ (Q34=الف) — لحظهٔ روشن‌شدن ردیابی روی یک کالا.
//
// 🔴 این کارت یک **عملیات یک‌طرفه** را توضیح می‌دهد، نه یک سوییچ ساده: از این
// لحظه کل موجودی فعلی یک پارتی «نامعلوم (اولیه)» می‌شود. متن عمداً عدد واقعی
// موجودی را می‌گوید تا مدیر پیش از زدن دکمه بداند چه مقداری قرار است برچسب
// «نامعلوم» بگیرد. موجودی جابه‌جا نمی‌شود و هیچ حرکت انباری ثبت نمی‌شود.
'use client'

import { useState } from 'react'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  Card,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { useOpenTracing } from '../../hooks/use-batches'

interface Props {
  productId: string
  productName: string
  stockQty: number
  featureTracing: boolean
  qtyLabel: string
}

export function OpenTracingCard({ productId, stockQty, featureTracing, qtyLabel }: Props) {
  const [mode, setMode] = useState<'BATCH' | 'SERIAL'>('BATCH')
  const openTracing = useOpenTracing()

  // Q35/Q37: کلید ماژول خاموش ⟹ هیچ دادهٔ تازه‌ای ساخته نمی‌شود. مسیر سرور هم
  // همین را ۴۲۲ می‌کند؛ این‌جا فقط دلیلش گفته می‌شود تا دکمهٔ بی‌اثر نماند.
  if (!featureTracing) {
    return (
      <Alert variant="secondary" appearance="light">
        <AlertIcon>
          <KeenIcon icon="information-2" />
        </AlertIcon>
        <AlertDescription>
          ردیابی پارتی و سریال برای این فروشگاه فعال نیست. برای روشن‌کردنش به
          «تنظیمات فروشگاه» بروید.
        </AlertDescription>
      </Alert>
    )
  }

  const serialBlocked = mode === 'SERIAL' && (stockQty < 0 || stockQty > 1)

  return (
    <Card className="p-4 space-y-3">
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold">ردیابی این کالا هنوز روشن نیست</h2>
        <p className="text-sm text-muted-foreground">
          با روشن‌کردن ردیابی، کل موجودی فعلی ({qtyLabel}) به یک پارتی با نام
          «نامعلوم (اولیه)» و بدون تاریخ انقضا منتقل می‌شود و در صندوق اول از همه
          مصرف خواهد شد. موجودی کالا تغییر نمی‌کند و هیچ حرکت انباری ثبت نمی‌شود.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="tracing-mode">نوع ردیابی</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as 'BATCH' | 'SERIAL')}>
            <SelectTrigger id="tracing-mode" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BATCH">پارتی (بچ)</SelectItem>
              <SelectItem value="SERIAL">سریال (هر واحد یکتا)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          disabled={openTracing.isPending || serialBlocked}
          onClick={() => openTracing.mutate({ productId, mode })}
        >
          <KeenIcon icon="check-circle" className="size-4" />
          روشن‌کردن ردیابی
        </Button>
      </div>

      {serialBlocked && (
        <Alert variant="warning" appearance="light">
          <AlertIcon>
            <KeenIcon icon="information-2" />
          </AlertIcon>
          <AlertDescription>
            «سریال یک پارتی با مقدار یک است» — برای شروع حالت سریال، موجودی فعلی کالا
            باید صفر یا یک باشد (اکنون {stockQty.toLocaleString('fa-IR')}). ابتدا کالا
            را با حالت «پارتی» ردیابی کنید یا موجودی را شمارش کنید.
          </AlertDescription>
        </Alert>
      )}
    </Card>
  )
}
