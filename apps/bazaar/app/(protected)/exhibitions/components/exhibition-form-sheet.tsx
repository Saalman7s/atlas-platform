// Source: apps/bazaar/app/(protected)/sponsors/components/sponsor-form-sheet.tsx (همان الگو)
//       + vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/category-form-sheet.tsx
//         (یک Sheet برای هر دو حالت «جدید» و «ویرایش»)
'use client'

import { useState } from 'react'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Button,
  Input,
  Label,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@atlas/ui'
import { useCreateExhibition, useUpdateExhibition } from '../hooks/use-exhibitions'
import type { ExhibitionRow } from '../types'

/** ISO datetime سرور → `YYYY-MM-DD` که JalaliDatePicker می‌خواهد */
function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : ''
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null یعنی «نمایشگاه جدید» */
  exhibition: ExhibitionRow | null
}

export function ExhibitionFormSheet({ open, onOpenChange, exhibition }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{exhibition ? 'ویرایش نمایشگاه' : 'نمایشگاه جدید'}</SheetTitle>
        </SheetHeader>
        {/* ⚠️ فرم فقط وقتی Sheet باز است mount می‌شود و `key` به ردیف هدف بسته است، پس
            مقدارهای اولیه با useState خوانده می‌شوند و افکتِ ریست لازم نیست. بدون این،
            بعد از ویرایش یک نمایشگاه مقدارهای قبلی روی «نمایشگاه جدید» می‌ماندند. */}
        {open && (
          <ExhibitionForm
            key={exhibition?.id ?? 'new'}
            exhibition={exhibition}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function ExhibitionForm({
  exhibition,
  onDone,
}: {
  exhibition: ExhibitionRow | null
  onDone: () => void
}) {
  const [title, setTitle] = useState(exhibition?.title ?? '')
  const [startDate, setStartDate] = useState(toDateInput(exhibition?.startDate))
  const [endDate, setEndDate] = useState(toDateInput(exhibition?.endDate))
  const [location, setLocation] = useState(exhibition?.location ?? '')

  const createMutation = useCreateExhibition()
  const updateMutation = useUpdateExhibition()
  const pending = createMutation.isPending || updateMutation.isPending
  const canSubmit = Boolean(title.trim() && startDate && endDate) && !pending

  async function handleSubmit() {
    if (!canSubmit) return
    const payload = {
      title: title.trim(),
      startDate,
      endDate,
      location: location.trim() || null,
    }
    if (exhibition) {
      await updateMutation.mutateAsync({ id: exhibition.id, ...payload })
    } else {
      await createMutation.mutateAsync(payload)
    }
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="exhibition-title">
            عنوان نمایشگاه <span className="text-destructive">*</span>
          </Label>
          <Input
            id="exhibition-title"
            placeholder="مثلاً «نمایشگاه پاییز ۱۴۰۵»"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>
              تاریخ شروع <span className="text-destructive">*</span>
            </Label>
            <JalaliDatePicker value={startDate} onChange={setStartDate} maxDate={endDate || undefined} />
          </div>
          <div className="space-y-1.5">
            <Label>
              تاریخ پایان <span className="text-destructive">*</span>
            </Label>
            <JalaliDatePicker value={endDate} onChange={setEndDate} minDate={startDate || undefined} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="exhibition-location">محل برگزاری</Label>
          <Input
            id="exhibition-location"
            placeholder="اختیاری"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={pending}>
          انصراف
        </Button>
        <Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
          {pending ? 'در حال ذخیره...' : exhibition ? 'ذخیرهٔ تغییرات' : 'ثبت نمایشگاه'}
        </Button>
      </SheetFooter>
    </>
  )
}
