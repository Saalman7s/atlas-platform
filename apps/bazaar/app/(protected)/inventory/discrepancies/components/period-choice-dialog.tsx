// Source: apps/bazaar/app/(protected)/users/components/change-password-dialog.tsx
//   (چیدمان Dialog/DialogBody/DialogFooter)
// فاز ۱۹ کارت ۱۵ — دیالوگ «دورهٔ جاری یا بازگشایی همان دوره» (OQ-4 = ج، کارت ۱۳).
//
// 🔴 هیچ گزینه‌ای پیش‌انتخاب نمی‌شود (متن کارت ۱۵ must: «Never preselect either
// option»). پس این دیالوگ **رادیو ندارد** — دو دکمهٔ هم‌وزن دارد و تا کاربر یکی را
// نزند هیچ درخواستی فرستاده نمی‌شود. یک گروه رادیو با هر پیش‌فرضی (حتی «هیچ‌کدام»
// به‌عنوان مقدار اولیه) همان چیزی است که سند منع کرده، چون ترتیب و حالت اولیه خودش
// یک پیشنهاد است.
//
// 🔴 این دیالوگ هیچ‌وقت دوره را بازگشایی نمی‌کند. «بازگشایی» فقط `periodChoice:
// 'REOPEN'` را به همان مسیر resolve می‌فرستد، و آن مسیر با یک ۴۰۹ `REOPEN_REQUIRED`
// جواب می‌دهد که Sheet آن را به‌صورت پیام + لینک /periods نشان می‌دهد. مسیر
// بازگشایی همان مسیر ممیزی‌شدهٔ صفحهٔ دوره‌ها می‌ماند (OQ-4 ج).
'use client'

import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  KeenIcon,
} from '@atlas/ui'
import { formatPeriodLabel, type ResolutionPeriodRef } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** دورهٔ «طبیعی» این ثبت — همان دورهٔ بستهٔ تاریخِ الان، نامش از خودِ پاسخ سرور. */
  naturalPeriod: ResolutionPeriodRef | null
  /** پیام خودِ سرور، بی‌بازنویسی. */
  message: string
  isPending: boolean
  onChoose: (choice: 'CURRENT_PERIOD' | 'REOPEN') => void
}

export function PeriodChoiceDialog({
  open,
  onOpenChange,
  naturalPeriod,
  message,
  isPending,
  onChoose,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>این نتیجه در کدام دوره ثبت شود؟</DialogTitle>
          <DialogDescription>
            {naturalPeriod
              ? `تاریخ این ثبت داخل ${formatPeriodLabel(naturalPeriod)} می‌افتد و آن دوره بسته است.`
              : 'تاریخ این ثبت داخل یک دورهٔ بسته می‌افتد.'}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <Alert variant="warning" appearance="light">
            <AlertIcon>
              <KeenIcon icon="warning" />
            </AlertIcon>
            <AlertDescription>{message}</AlertDescription>
          </Alert>
          <ul className="text-xs text-muted-foreground space-y-2 list-disc ps-5">
            <li>
              <span className="font-medium text-foreground">ثبت در دورهٔ جاری</span> — سند
              در آخرین دورهٔ باز می‌نشیند؛ دورهٔ بستهٔ گذشته و اعداد منتشرشده‌اش دست‌نخورده
              می‌مانند.
            </li>
            <li>
              <span className="font-medium text-foreground">بازگشایی همان دوره</span> —
              اثر در همان دورهٔ قدیم می‌نشیند، ولی بازگشایی را خودتان از صفحهٔ دوره‌ها
              انجام می‌دهید؛ این‌جا هیچ دوره‌ای بازگشایی نمی‌شود.
            </li>
          </ul>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            انصراف
          </Button>
          {/* دو دکمهٔ هم‌وزن — هیچ‌کدام primary نیست، تا یکی «پیشنهاد» دیده نشود */}
          <Button variant="mono" disabled={isPending} onClick={() => onChoose('CURRENT_PERIOD')}>
            ثبت در دورهٔ جاری
          </Button>
          <Button variant="mono" disabled={isPending} onClick={() => onChoose('REOPEN')}>
            بازگشایی همان دوره
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
