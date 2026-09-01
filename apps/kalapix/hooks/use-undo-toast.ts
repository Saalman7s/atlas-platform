'use client'

import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { kalapixRequest } from '@/lib/kalapix-client'

/**
 * Every write-action mutation in kalapix that returns an `undoLogId` should
 * report success through this instead of a bare `toast.success` — it adds
 * a "بازگردانی" action button to the toast that calls `POST /undo/:id`,
 * so operators can safely try a live-writing action and revert it rather
 * than being afraid to test it at all.
 */
export function useUndoToast() {
  const undoMutation = useMutation({
    mutationFn: (undoLogId: number) => kalapixRequest<{ ok: boolean }>(`undo/${undoLogId}`, { method: 'POST' }),
    onError: (error: Error) => toast.error(error.message),
  })

  const notifyWithUndo = (message: string, undoLogId: number | null | undefined, onUndone?: () => void) => {
    if (!undoLogId) {
      toast.success(message)
      return
    }
    toast.success(message, {
      action: {
        label: 'بازگردانی',
        onClick: () => {
          undoMutation.mutate(undoLogId, {
            onSuccess: () => {
              toast.success('بازگردانی شد')
              onUndone?.()
            },
          })
        },
      },
      duration: 15000,
    })
  }

  return { notifyWithUndo, isUndoing: undoMutation.isPending }
}
