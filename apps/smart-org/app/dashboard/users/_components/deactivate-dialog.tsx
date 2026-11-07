// غیرفعال‌سازی عضو — بدون حذف (قاعده‌ی خانگی: isActive=false به‌جای delete)
'use client'

import { Button } from '@atlas/ui'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@atlas/ui'
import { useSetMemberActive } from '../_hooks'
import type { MemberRow } from '../_hooks'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: MemberRow | null
}

export function DeactivateDialog({ open, onOpenChange, member }: Props) {
  const toggleMutation = useSetMemberActive()

  const isDeactivating = member?.isActive !== false

  function handleConfirm() {
    if (!member) return
    toggleMutation.mutate(
      { id: member.id, isActive: !member.isActive },
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isDeactivating ? 'غیرفعال‌سازی کاربر' : 'فعال‌سازی کاربر'}
          </DialogTitle>
          <DialogDescription>
            {isDeactivating
              ? `حساب «${member?.user.fullName}» غیرفعال می‌شود و کاربر دیگر نمی‌تواند وارد شود. این عمل قابل بازگشت است.`
              : `حساب «${member?.user.fullName}» دوباره فعال می‌شود.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={toggleMutation.isPending}
          >
            انصراف
          </Button>
          <Button
            variant={isDeactivating ? 'destructive' : 'primary'}
            disabled={toggleMutation.isPending || !member}
            onClick={handleConfirm}
          >
            {toggleMutation.isPending
              ? 'در حال اجرا...'
              : isDeactivating
              ? 'غیرفعال‌سازی'
              : 'فعال‌سازی'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
