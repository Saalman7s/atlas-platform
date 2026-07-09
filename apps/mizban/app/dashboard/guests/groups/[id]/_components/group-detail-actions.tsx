'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { useExitGroup, useGroupDeposits } from '@/hooks/use-reception'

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

export function GroupDetailActions({ groupId, hasAdmitted }: { groupId: string; hasAdmitted: boolean }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const exitGroup = useExitGroup()
  const { data: depositsData } = useGroupDeposits(open ? groupId : null)
  const deposits: DepositRow[] = depositsData?.data?.items ?? []

  if (!hasAdmitted) return null

  return (
    <>
      <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
        <KeenIcon icon="exit-left" className="me-1.5" />
        خروج کامل گروه
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>خروج کامل گروه</DialogTitle>
            <DialogDescription>سرپرست و همه‌ی اعضای پذیرش‌شده‌ی این گروه از مجموعه خارج می‌شوند.</DialogDescription>
          </DialogHeader>
          {deposits.length > 0 && (
            <Alert variant="warning">
              <AlertTitle>یادآوری: تحویل امانات</AlertTitle>
              <AlertDescription>
                <p className="mb-2">قبض‌های زیر به نام اعضای این گروه امانت گذاشته شده و هم‌زمان با خروج بازگشت‌خورده ثبت می‌شود؛ لطفاً اقلام را فیزیکاً تحویل دهید:</p>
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
            <Button variant="outline" onClick={() => setOpen(false)}>انصراف</Button>
            <Button
              variant="destructive"
              disabled={exitGroup.isPending}
              onClick={() =>
                exitGroup.mutate(groupId, {
                  onSuccess: () => {
                    setOpen(false)
                    router.refresh()
                  },
                })
              }
            >
              {exitGroup.isPending ? 'در حال ثبت خروج...' : 'تایید خروج گروه'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
