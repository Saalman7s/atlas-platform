// فاز ۲۴ گام ۱ / کارت ۵ — اقدام «ایجاد کدینگ پیش‌فرض» با چهار گزینه (ت۱۱ + ت۱۲).
'use client'

import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  RadioGroup,
  RadioGroupItem,
} from '@atlas/ui'
import { CHART_VARIANT_LABELS, type ChartVariantKey } from '@/lib/accounting/types'
import { useGenerateDefaultChart } from '../hooks/use-accounts'

const VARIANT_DESCRIPTIONS: Record<ChartVariantKey, string> = {
  RETAIL: 'کدینگ سبک برای فروشگاه — عرض کد ۱/۲/۴',
  TRADING: 'کدینگ برای کسب‌وکار بازرگانی/توزیع — عرض کد ۱/۲/۴',
  MANUFACTURING: 'کدینگ برای کسب‌وکار تولیدی — مواد اولیه، کار در جریان ساخت، عرض کد ۱/۲/۴',
  IRAN_STANDARD: 'کدینگ کامل سازمان حسابرسی (۳۶۴ سرفصل) — عرض کد ۲/۴/۶',
}

const VARIANT_ORDER: ChartVariantKey[] = ['RETAIL', 'TRADING', 'MANUFACTURING', 'IRAN_STANDARD']

export function DefaultChartDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [variant, setVariant] = useState<ChartVariantKey>('RETAIL')
  const generate = useGenerateDefaultChart()

  async function handleConfirm() {
    await generate.mutateAsync(variant)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>ایجاد کدینگ پیش‌فرض</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <p className="text-sm text-muted-foreground">
            یک نسخهٔ کدینگ انتخاب کنید — این حساب‌ها دادهٔ واقعی خود سازمان می‌شوند و بعداً
            آزادید هر ردیف را ویرایش کنید. این اقدام فقط یک‌بار (وقتی سازمان هیچ حسابی
            ندارد) در دسترس است.
          </p>
          <RadioGroup value={variant} onValueChange={(v) => setVariant(v as ChartVariantKey)} className="gap-3">
            {VARIANT_ORDER.map((key) => (
              <div key={key} className="flex items-start gap-2 rounded-md border border-border p-2.5">
                <RadioGroupItem value={key} id={`chart-variant-${key}`} className="mt-0.5" />
                <Label htmlFor={`chart-variant-${key}`} className="cursor-pointer font-normal flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">{CHART_VARIANT_LABELS[key]}</span>
                  <span className="text-xs text-muted-foreground">{VARIANT_DESCRIPTIONS[key]}</span>
                </Label>
              </div>
            ))}
          </RadioGroup>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={generate.isPending}>
            انصراف
          </Button>
          <Button variant="primary" onClick={handleConfirm} disabled={generate.isPending}>
            {generate.isPending ? 'در حال ساخت...' : 'ساخت کدینگ پیش‌فرض'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
