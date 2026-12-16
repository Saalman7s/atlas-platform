'use client'

import { toast } from 'sonner'
import { Button } from '@atlas/ui'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@atlas/ui'
import { useExitPerson, usePersonDeposits } from '@/hooks/use-reception'

interface DepositItem {
  id: string
  title: string
  quantity: number
}

interface DepositRow {
  id: string
  receiptNumber: number
  items: DepositItem[]
}

export function ExitPersonDialog({
  personId,
  open,
  onOpenChange,
  onExited,
  apiBase = 'mizban',
}: {
  personId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onExited?: () => void
  apiBase?: 'mizban' | 'hosting'
}) {
  const exitPerson = useExitPerson(apiBase)
  const { data: depositsData } = usePersonDeposits(open ? personId : null, apiBase)
  const deposits: DepositRow[] = depositsData?.data?.items ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>خروج میهمان</DialogTitle>
          <DialogDescription>این میهمان از مجموعه خارج می‌شود. این عملیات قابل بازگشت نیست.</DialogDescription>
        </DialogHeader>
        {deposits.length > 0 && (
          <Alert variant="warning">
            <AlertTitle>یادآوری: تحویل امانات</AlertTitle>
            <AlertDescription>
              <p className="mb-2">قبض‌های زیر به نام این فرد امانت گذاشته شده و هم‌زمان با خروج بازگشت‌خورده ثبت می‌شود؛ لطفاً اقلام را فیزیکاً تحویل دهید:</p>
              <ul className="space-y-1">
                {deposits.map((d) => (
                  <li key={d.id} className="text-sm">
                    قبض #{d.receiptNumber}: {d.items.map((i) => `${i.title} (${i.quantity})`).join('، ')}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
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
