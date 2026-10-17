// Source: apps/bazaar/app/(protected)/stakeholders/components/stakeholder-form-sheet.tsx (همان الگو)
// فاز ۱۷ گام ۵ — Sheet تنظیمات تقسیم سود (کارت ۱۱).
'use client'

import { useEffect, useState } from 'react'
import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@atlas/ui'
import { useProfitShareSettings, useUpdateProfitShareSettings } from '../hooks/use-profit-share-settings'
import { validateProfitShares } from '@/lib/capital/share-settings'
import { useStakeholders } from '../hooks/use-stakeholders'
import type { LossBearing } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ProfitShareSettingsSheet({ open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>تنظیمات تقسیم سود</SheetTitle>
        </SheetHeader>
        {open && <ProfitShareSettingsForm onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function ProfitShareSettingsForm({ onDone }: { onDone: () => void }) {
  const { data: settingsRes } = useProfitShareSettings()
  const { data: stakeholdersRes } = useStakeholders()
  const updateMutation = useUpdateProfitShareSettings()

  const current = settingsRes?.data
  const [capitalSharePercent, setCapitalSharePercent] = useState(current?.capitalSharePercent ?? 40)
  const [lossBearing, setLossBearing] = useState<LossBearing>(current?.lossBearing ?? 'CAPITAL_ONLY')
  const [retainedProfitEarnsCapitalReturn, setRetainedProfitEarnsCapitalReturn] = useState(
    current?.retainedProfitEarnsCapitalReturn ?? true,
  )

  // وقتی داده از سرور رسید فرم را به‌روز کن
  useEffect(() => {
    if (current) {
      setCapitalSharePercent(current.capitalSharePercent)
      setLossBearing(current.lossBearing)
      setRetainedProfitEarnsCapitalReturn(current.retainedProfitEarnsCapitalReturn)
    }
  }, [current])

  // اعتبارسنجی client-side — همان validateProfitShares از کارت ۰۳، هرگز دوباره پیاده‌سازی نمی‌شود
  const activePartners = (stakeholdersRes?.data.items ?? []).filter(
    (s) => s.kind === 'PARTNER' && s.isActive,
  )
  const clientValidationError = validateProfitShares(activePartners, capitalSharePercent)

  const pending = updateMutation.isPending
  const canSubmit = !clientValidationError && !pending

  async function handleSubmit() {
    if (!canSubmit) return
    await updateMutation.mutateAsync({ capitalSharePercent, lossBearing, retainedProfitEarnsCapitalReturn })
    onDone()
  }

  // درصد سرمایه با ارقام فارسی
  const fa = (n: number) => n.toLocaleString('fa-IR')

  return (
    <>
      <SheetBody className="space-y-5">
        {/* یادآوری مهم: این تنظیمات روی دوره‌های بسته اثر ندارند */}
        <div className="rounded-md border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          تغییر این تنظیمات روی دوره‌های <strong>بسته</strong> هیچ اثری ندارد — اسنپ‌شات آن
          دوره‌ها منجمد است. درصدهای جدید از دورهٔ بعد از بستن اعمال می‌شوند.
        </div>

        {/* سهم سرمایه */}
        <div className="space-y-1.5">
          <Label htmlFor="capital-share-percent">
            سهم استخر سرمایه از سود خالص (٪)
          </Label>
          <input
            id="capital-share-percent"
            type="number"
            dir="ltr"
            min={0}
            max={100}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={capitalSharePercent}
            onChange={(e) =>
              setCapitalSharePercent(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
            }
          />
          <p className="text-xs text-muted-foreground leading-6">
            پیش‌فرض: {fa(40)}٪ — باقی‌مانده ({fa(100 - capitalSharePercent)}٪) سهم مدیریت شرکاست.
            مجموع این دو باید دقیقاً ۱۰۰٪ باشد.
          </p>
          {clientValidationError && (
            <p className="text-xs text-destructive">{clientValidationError}</p>
          )}
        </div>

        {/* تحمل زیان */}
        <div className="space-y-1.5">
          <Label>تحمل زیان</Label>
          <Select
            value={lossBearing}
            onValueChange={(v) => setLossBearing(v as LossBearing)}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="CAPITAL_ONLY">فقط سرمایه (پیش‌فرض)</SelectItem>
              <SelectItem value="SAME_AS_PROFIT">مانند تقسیم سود</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground leading-6">
            {lossBearing === 'CAPITAL_ONLY'
              ? `استخر سرمایه ${fa(capitalSharePercent)}٪ سود می‌گیرد ولی ۱۰۰٪ زیان را تحمل می‌کند — ` +
                'ساختار رایج: سهم مدیریت «حق‌الزحمهٔ عملکرد» است و در دورهٔ زیان‌ده به آن تعلق نمی‌گیرد ' +
                '(بند ۶-۴؛ تصمیم سعید). قابل تغییر است.'
              : 'زیان با همان نسبت تقسیم سود سرشکن می‌شود — سرمایه و مدیریت سهم برابری از زیان می‌برند.'}
          </p>
        </div>

        {/* سود انباشته و بازدهی سرمایه */}
        <div className="space-y-1.5">
          <Label>سود انباشته در وزن سرمایه</Label>
          <Select
            value={retainedProfitEarnsCapitalReturn ? 'true' : 'false'}
            onValueChange={(v) => setRetainedProfitEarnsCapitalReturn(v === 'true')}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="true">بله — سود انباشته بازدهی سرمایه می‌گیرد (پیش‌فرض)</SelectItem>
              <SelectItem value="false">خیر — سود انباشته فقط در دفتر ثبت می‌شود</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground leading-6">
            {retainedProfitEarnsCapitalReturn
              ? 'سود نگه‌داشته‌شده به سرمایهٔ هر ذی‌نفع اضافه و در وزن‌دهی زمانی حساب می‌شود — ' +
                'سهم شرکا از استخر سرمایه هر فصل رشد می‌کند و سهم سرمایه‌گذاران کوچک می‌شود (بند ۶-۹).'
              : 'سود انباشته مانده را در دفتر بالا می‌برد ولی در محاسبهٔ وزن زمانی سرمایه نادیده گرفته می‌شود.'}
          </p>
        </div>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={pending}>انصراف</Button>
        <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
          {pending ? 'در حال ذخیره...' : 'ذخیرهٔ تنظیمات'}
        </Button>
      </SheetFooter>
    </>
  )
}
