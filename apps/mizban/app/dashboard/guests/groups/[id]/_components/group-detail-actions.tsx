'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { useExitGroup } from '@/hooks/use-reception'

export function GroupDetailActions({ groupId, hasAdmitted }: { groupId: string; hasAdmitted: boolean }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const exitGroup = useExitGroup()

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
