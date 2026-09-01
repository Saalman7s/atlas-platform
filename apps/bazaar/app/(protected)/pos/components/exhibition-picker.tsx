// انتخاب/ساخت نمایشگاه — پیش‌نیاز سقف تقسیم پرداخت با شرکت پشتیبان (فاز ۳ بخش ب)، چون
// سقف مصرفی هر کد ملی در بستر یک نمایشگاه تعریف می‌شود. پیش از این فاز هیچ CRUD ای برای
// نمایشگاه نبود؛ این‌جا حداقلی لازم است، نه یک صفحهٔ مدیریت کامل.
'use client'

import { useState } from 'react'
import {
  Button,
  Input,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { useCreateExhibition, useExhibitionList } from '../../sponsors/hooks/use-sponsors'

// Radix Select آیتم با value="" را نمی‌پذیرد — پس گزینهٔ «بدون نمایشگاه» یک مقدار
// نگهبان (sentinel) دارد و در onChange دوباره به null نگاشت می‌شود
const NONE_VALUE = '__none__'

interface ExhibitionPickerProps {
  value: string | null
  onChange: (exhibitionId: string | null) => void
}

export function ExhibitionPicker({ value, onChange }: ExhibitionPickerProps) {
  const { data } = useExhibitionList()
  const exhibitions = data?.data.items ?? []
  const createExhibition = useCreateExhibition()
  const [isCreating, setIsCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  async function handleCreate() {
    if (!title.trim() || !startDate || !endDate) return
    const res = (await createExhibition.mutateAsync({ title: title.trim(), startDate, endDate })) as {
      data: { id: string }
    }
    onChange(res.data.id)
    setIsCreating(false)
    setTitle('')
    setStartDate('')
    setEndDate('')
  }

  if (isCreating) {
    return (
      <div className="space-y-2 rounded-md border border-border p-3">
        <Label className="text-xs text-muted-foreground">نمایشگاه جدید</Label>
        <Input placeholder="عنوان نمایشگاه" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="primary"
            disabled={!title.trim() || !startDate || !endDate || createExhibition.isPending}
            onClick={handleCreate}
          >
            ثبت نمایشگاه
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setIsCreating(false)}>
            انصراف
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        value={value ?? NONE_VALUE}
        onValueChange={(v) => onChange(v === NONE_VALUE ? null : v)}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="بدون نمایشگاه — فروش عادی" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE_VALUE}>بدون نمایشگاه — فروش عادی</SelectItem>
          {exhibitions.map((ex) => (
            <SelectItem key={ex.id} value={ex.id}>
              {ex.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="button" variant="outline" size="sm" mode="icon" aria-label="نمایشگاه جدید" onClick={() => setIsCreating(true)}>
        <KeenIcon icon="plus" className="size-3.5" />
      </Button>
    </div>
  )
}
