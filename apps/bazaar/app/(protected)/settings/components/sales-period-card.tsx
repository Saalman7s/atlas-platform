// «دورهٔ جاری فروش» — تنظیم یک‌باره‌ای که جای انتخاب نمایشگاه سر هر فاکتور را می‌گیرد.
//
// محرک از میدان (۱۴۰۵/۰۶/۱۱): در نمایشگاه، شرکت پشتیبانِ تعریف‌شده در صفحهٔ فروش
// اصلاً در فهرست نمی‌آمد. علتش این بود که فهرست شرکت‌ها فقط وقتی پر می‌شود که یک
// نمایشگاه انتخاب شده باشد، و انتخاب آن سر هر فاکتور در شلوغی صندوق عملاً انجام
// نمی‌شد. حالا یک بار این‌جا تنظیم می‌شود.
//
// پایان نمایشگاه = برگرداندن به «فروش عادی». فروش اجناس هیچ تغییری نمی‌کند؛ فقط
// مشارکت شرکت از مبلغ خارج می‌شود.
'use client'

import { useState } from 'react'
import {
  Alert,
  AlertIcon,
  AlertTitle,
  Button,
  Card,
  CardHeader,
  CardTitle,
  Input,
  KeenIcon,
  Label,
} from '@atlas/ui'
import { useCreateExhibition, useExhibitionList } from '../../sponsors/hooks/use-sponsors'

interface SalesPeriodCardProps {
  value: string | null
  onChange: (exhibitionId: string | null) => void
  /** وقتی ماژول پشتیبان خاموش است، این تنظیم اثری بر مبلغ ندارد و باید گفته شود */
  sponsorEnabled: boolean
}

export function SalesPeriodCard({ value, onChange, sponsorEnabled }: SalesPeriodCardProps) {
  const { data } = useExhibitionList()
  const exhibitions = data?.data.items ?? []
  const createExhibition = useCreateExhibition()

  const [isCreating, setIsCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  async function handleCreate() {
    if (!title.trim() || !startDate || !endDate) return
    const res = (await createExhibition.mutateAsync({
      title: title.trim(),
      startDate,
      endDate,
    })) as { data: { id: string } }
    // نمایشگاه تازه‌ساخته بلافاصله دورهٔ جاری می‌شود — دلیل ساختنش همین است
    onChange(res.data.id)
    setIsCreating(false)
    setTitle('')
    setStartDate('')
    setEndDate('')
  }

  const selected = exhibitions.find((e) => e.id === value) ?? null

  return (
    <Card className="p-5 space-y-4">
      <CardHeader className="px-0 pt-0">
        <CardTitle>دورهٔ جاری فروش</CardTitle>
      </CardHeader>

      <p className="text-xs text-muted-foreground">
        اگر نمایشگاهی انتخاب شود، پنل شرکت پشتیبان روی <strong>هر فاکتور</strong> خودکار فعال
        است و اپراتور لازم نیست چیزی انتخاب کند. با پایان نمایشگاه این را روی «فروش عادی»
        بگذارید؛ فروش بدون هیچ تغییر دیگری ادامه می‌یابد و فقط مشارکت شرکت از مبلغ خارج می‌شود.
      </p>

      {!isCreating && (
        <div className="space-y-1.5">
          <Label htmlFor="activeExhibition">دوره</Label>
          <div className="flex items-center gap-2">
            <select
              id="activeExhibition"
              className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value || null)}
            >
              <option value="">فروش عادی — بدون شرکت پشتیبان</option>
              {exhibitions.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreating(true)}
              data-testid="settings-new-exhibition"
            >
              <KeenIcon icon="plus" className="me-1 size-3.5" />
              نمایشگاه جدید
            </Button>
          </div>
        </div>
      )}

      {isCreating && (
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
              ثبت و انتخاب به‌عنوان دورهٔ جاری
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setIsCreating(false)}>
              انصراف
            </Button>
          </div>
        </div>
      )}

      {selected && (
        <Alert variant="success" appearance="light">
          <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
          <AlertTitle>
            دورهٔ جاری: «{selected.title}» — پنل شرکت پشتیبان روی هر فاکتور فعال است.
          </AlertTitle>
        </Alert>
      )}

      {selected && !sponsorEnabled && (
        <Alert variant="warning" appearance="light">
          <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
          <AlertTitle>
            ماژول «طرح شرکت پشتیبان» خاموش است، پس این دوره اثری بر مبلغ فاکتور ندارد.
          </AlertTitle>
        </Alert>
      )}
    </Card>
  )
}
