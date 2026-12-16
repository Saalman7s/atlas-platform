// Source: apps/mizban/components/common/cancel-person-dialog.tsx (همان الگو، برای حذف کامل)
'use client'

import { toast } from 'sonner'
import { Button } from '@atlas/ui'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@atlas/ui'
import { useDeletePerson } from '@/hooks/use-reception'

export function DeletePersonDialog({
  personId,
  open,
  onOpenChange,
  onDeleted,
  apiBase = 'mizban',
}: {
  personId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted?: () => void
  apiBase?: 'mizban' | 'hosting'
}) {
  const deletePerson = useDeletePerson(apiBase)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>حذف کامل میهمان</DialogTitle>
          <DialogDescription>
            رکورد این میهمان به‌طور کامل و برای همیشه از دیتابیس حذف می‌شود؛ این با «لغو ثبت» فرق
            دارد و قابل بازگشت نیست. این عملیات فقط برای میهمانانی مجاز است که هیچ کارت/تردد/امانتی
            به آن‌ها لینک نشده باشد؛ در غیر این صورت سرور درخواست را رد می‌کند و باید از «لغو ثبت»
            استفاده کنید.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>انصراف</Button>
          <Button
            variant="destructive"
            disabled={deletePerson.isPending || !personId}
            onClick={() =>
              personId &&
              deletePerson.mutate(personId, {
                onSuccess: () => {
                  onOpenChange(false)
                  onDeleted?.()
                },
                onError: (e) => toast.error(e.message || 'خطا در حذف میهمان'),
              })
            }
          >
            {deletePerson.isPending ? 'در حال حذف...' : 'تایید حذف کامل'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
