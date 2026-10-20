// فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۲ب) — دکمه و دیالوگ تأیید استهلاک روی دورهٔ CLOSED+COVERED
// بدون تأیید. فقط برای ADMIN/SUPER_ADMIN نمایش داده می‌شود (گارد هم در page.tsx و هم
// در API route هست؛ این‌جا نمایش مشروط برای UX است).
//
// «لغو تأیید» وجود ندارد (پاسخ ۰۴) — تأیید فقط با بازگشایی پاک می‌شود (ق۱۲ بند ۴).
// پس از تأیید موفق، queries باطل می‌شوند و کامپوننت از DOM حذف می‌شود (parent
// شرط نمایش را بررسی می‌کند: depreciationApproval !== null).
//
// Source الگوی دیالوگ: reopen-period-panel.tsx (همین پوشه).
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
  KeenIcon,
} from '@atlas/ui'
import { useApproveDepreciation } from '../hooks/use-period-detail'

export function DepreciationApprovalButton({
  periodId,
  jalaliYear,
  quarter,
}: {
  periodId: string
  jalaliYear: number
  quarter: number
}) {
  const [open, setOpen] = useState(false)
  const approve = useApproveDepreciation(periodId)

  async function handleConfirm() {
    try {
      await approve.mutateAsync()
      setOpen(false)
    } catch {
      // toast از useApproveDepreciation در onError — این‌جا فقط دیالوگ را باز می‌گذاریم
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              تأیید استهلاک دورهٔ {jalaliYear.toLocaleString('fa-IR')} فصل {quarter.toLocaleString('fa-IR')}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <p className="text-sm text-muted-foreground leading-6">
              با تأیید، ثبت می‌شود که استهلاک این دوره توسط مدیر بررسی و تأیید شده.
              این تأیید روی محاسبهٔ سود اثر ندارد — فقط قید «در انتظار تأیید» را
              برمی‌دارد.
            </p>
            <p className="text-xs text-muted-foreground">
              برای لغو تأیید، دوره را بازگشایی کنید — تأیید با بازگشایی پاک می‌شود.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={approve.isPending}
            >
              انصراف
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirm}
              disabled={approve.isPending}
            >
              {approve.isPending ? 'در حال ثبت...' : 'تأیید استهلاک دوره'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <KeenIcon icon="check-circle" className="size-4" />
        تأیید استهلاک دوره
      </Button>
    </>
  )
}
