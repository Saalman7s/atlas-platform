// Source: apps/bazaar/app/(protected)/stakeholders/components/stakeholder-form-sheet.tsx
// (همان الگوی Sheet؛ این‌جا فقط «دورهٔ مالی جدید» — نه ویرایش، نه حذف).
//
// 🔴 طبق کارت ۰۹: این Sheet فقط `{ jalaliYear, quarter }` می‌گیرد. تاریخ شروع/پایان
// سمت سرور از jalaliQuarterRange ساخته می‌شود (کارت ۰۶) — نه بازهٔ تاریخ آزاد، نه
// ارسال startDate/endDate از این‌جا؛ یک «فصل» که کاربر با دست کشیده یک فصل جلالی نیست.
'use client'

import { useState } from 'react'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import {
  Button,
  Input,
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
import { useCreatePeriod } from '../hooks/use-periods'
import { QUARTER_MONTHS_LABEL } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CURRENT_JALALI_YEAR = getJalaliYear()
const CURRENT_QUARTER = Math.ceil(getJalaliMonth() / 3)

export function PeriodFormSheet({ open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>دورهٔ مالی جدید</SheetTitle>
        </SheetHeader>
        {open && <PeriodForm onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function PeriodForm({ onDone }: { onDone: () => void }) {
  const [jalaliYear, setJalaliYear] = useState(CURRENT_JALALI_YEAR)
  const [quarter, setQuarter] = useState(CURRENT_QUARTER)

  const createMutation = useCreatePeriod()
  const pending = createMutation.isPending
  const canSubmit = jalaliYear >= 1300 && jalaliYear <= 1500 && !pending

  async function handleSubmit() {
    if (!canSubmit) return
    await createMutation.mutateAsync({ jalaliYear, quarter })
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="period-year">سال شمسی <span className="text-destructive">*</span></Label>
          <Input
            id="period-year"
            type="number"
            dir="ltr"
            min={1300}
            max={1500}
            value={jalaliYear}
            onChange={(e) => setJalaliYear(Number(e.target.value) || CURRENT_JALALI_YEAR)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>فصل</Label>
          <Select value={String(quarter)} onValueChange={(v) => setQuarter(Number(v))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4].map((q) => (
                <SelectItem key={q} value={String(q)}>
                  فصل {q.toLocaleString('fa-IR')} ({QUARTER_MONTHS_LABEL[q]})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground leading-6">
            تاریخ شروع و پایان دوره خودکار از روی سال و فصل ساخته می‌شود — بازهٔ آزاد
            اینجا ممکن نیست.
          </p>
        </div>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={pending}>انصراف</Button>
        <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
          {pending ? 'در حال ذخیره...' : 'ساخت دوره'}
        </Button>
      </SheetFooter>
    </>
  )
}
