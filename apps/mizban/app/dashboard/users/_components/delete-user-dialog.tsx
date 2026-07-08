// Source: apps/mizban/components/common/delete-person-dialog.tsx (همان الگو)
'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { useDeleteUser } from '@/hooks/use-users'

interface DeleteUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: { id: string; fullName: string } | null
}

export function DeleteUserDialog({ open, onOpenChange, user }: DeleteUserDialogProps) {
  const deleteMutation = useDeleteUser()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>حذف کاربر</DialogTitle>
          <DialogDescription>
            حساب «{user?.fullName}» برای همیشه حذف می‌شود و قابل بازگشت نیست.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>انصراف</Button>
          <Button
            variant="destructive"
            disabled={deleteMutation.isPending || !user}
            onClick={() =>
              user &&
              deleteMutation.mutate(user.id, {
                onSuccess: () => onOpenChange(false),
              })
            }
          >
            {deleteMutation.isPending ? 'در حال حذف...' : 'تایید حذف'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
