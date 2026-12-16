// Source: apps/mizban/components/common/exit-person-dialog.tsx (همان الگو، برای لغو ثبت اشتباه)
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
import { useCancelPerson } from '@/hooks/use-reception'

export function CancelPersonDialog({
  personId,
  open,
  onOpenChange,
  onCancelled,
  apiBase = 'mizban',
}: {
  personId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCancelled?: () => void
  apiBase?: 'mizban' | 'hosting'
}) {
  const cancelPerson = useCancelPerson(apiBase)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>لغو ثبت میهمان</DialogTitle>
          <DialogDescription>
            برای مواردی که به‌اشتباه ثبت شده‌اند، نه برای خروج معمول. کارت تردد (اگر صادر شده) باطل
            می‌شود و کد ملی آزاد می‌شود تا در صورت نیاز دوباره به‌درستی ثبت شود. سوابق تردد/امانت
            قبلی این فرد حذف نمی‌شود، فقط از فهرست میهمانان فعال کنار می‌رود. این عملیات قابل بازگشت
            نیست.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>انصراف</Button>
          <Button
            variant="destructive"
            disabled={cancelPerson.isPending || !personId}
            onClick={() =>
              personId &&
              cancelPerson.mutate(personId, {
                onSuccess: () => {
                  onOpenChange(false)
                  onCancelled?.()
                },
                onError: () => toast.error('خطا در لغو ثبت میهمان'),
              })
            }
          >
            {cancelPerson.isPending ? 'در حال لغو...' : 'تایید لغو ثبت'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
