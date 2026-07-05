'use client'

import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { useExitPerson } from '@/hooks/use-reception'

export function ExitPersonDialog({
  personId,
  open,
  onOpenChange,
  onExited,
}: {
  personId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onExited?: () => void
}) {
  const exitPerson = useExitPerson()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>خروج میهمان</DialogTitle>
          <DialogDescription>این میهمان از مجموعه خارج می‌شود. این عملیات قابل بازگشت نیست.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>انصراف</Button>
          <Button
            variant="destructive"
            disabled={exitPerson.isPending || !personId}
            onClick={() =>
              personId &&
              exitPerson.mutate(personId, {
                onSuccess: () => {
                  onOpenChange(false)
                  onExited?.()
                },
                onError: () => toast.error('خطا در خروج میهمان'),
              })
            }
          >
            {exitPerson.isPending ? 'در حال ثبت خروج...' : 'تایید خروج'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
