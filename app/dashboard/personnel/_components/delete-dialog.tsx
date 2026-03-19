'use client'
import { useState } from 'react'
import { toast } from 'sonner'
import { useDeletePersonnel } from '@/hooks/use-personnel'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'

interface DeleteDialogProps {
  id: string
  name: string
  onClose: () => void
}

export function DeleteDialog({ id, name, onClose }: DeleteDialogProps) {
  const { mutateAsync, isPending } = useDeletePersonnel()

  async function handleDelete() {
    try {
      await mutateAsync(id)
      toast.success('پرسنل با موفقیت حذف شد')
      onClose()
    } catch (e: any) {
      toast.error(e.message ?? 'خطا در حذف پرسنل')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-background rounded-xl shadow-xl p-6 w-full max-w-sm mx-4"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-lg font-bold mb-2">تأیید حذف</h3>
        <p className="text-muted-foreground text-sm mb-4">
          آیا از حذف <strong>{name}</strong> اطمینان دارید؟ این عمل قابل بازگشت نیست.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={onClose} disabled={isPending}>انصراف</Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isPending}>
            {isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}
