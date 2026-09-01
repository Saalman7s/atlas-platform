'use client'

import type { ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Badge, Button, KeenIcon } from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import { useJobStatus } from '@/hooks/use-job-status'
import type { KalapixCancelResult, KalapixJobRef } from '@/lib/types'

export function JobProgress({
  job,
  label,
  formatResult,
  onRetry,
  onDismiss,
}: {
  job: KalapixJobRef
  label: string
  formatResult?: (returnvalue: unknown) => ReactNode
  onRetry?: () => void
  onDismiss?: () => void
}) {
  const queryClient = useQueryClient()
  const { state, returnvalue, failedReason } = useJobStatus(job.queue, job.jobId)

  const cancelMutation = useMutation({
    mutationFn: () =>
      kalapixRequest<KalapixCancelResult>(`jobs/${job.queue}/${job.jobId}/cancel`, { method: 'POST' }),
    onSuccess: (result) => {
      if (result.ok) {
        toast.success('عملیات لغو شد')
        onDismiss?.()
      } else {
        toast.error(result.message ?? 'در حال اجراست و قابل لغو نیست')
      }
      queryClient.invalidateQueries({ queryKey: ['kalapix', 'job', job.queue, job.jobId] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (!state) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <KeenIcon icon="loading" className="animate-spin size-3.5" />
        {label}: در حال دریافت وضعیت…
      </div>
    )
  }

  if (state === 'completed') {
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <Badge variant="success" appearance="light" className="gap-1">
          <KeenIcon icon="check-circle" className="size-3.5" /> {label}
        </Badge>
        {formatResult && <div className="text-muted-foreground">{formatResult(returnvalue)}</div>}
        {onDismiss && (
          <Button size="sm" variant="ghost" className="h-6 px-1.5" onClick={onDismiss}>
            <KeenIcon icon="cross" className="size-3" />
          </Button>
        )}
      </div>
    )
  }

  if (state === 'failed') {
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <Badge variant="destructive" appearance="light" className="gap-1">
          <KeenIcon icon="cross" className="size-3.5" /> {label}: ناموفق
        </Badge>
        {failedReason && <span className="text-destructive">{failedReason}</span>}
        {onRetry && (
          <Button size="sm" variant="outline" className="h-6 px-2" onClick={onRetry}>
            تلاش مجدد
          </Button>
        )}
        {onDismiss && (
          <Button size="sm" variant="ghost" className="h-6 px-1.5" onClick={onDismiss}>
            <KeenIcon icon="cross" className="size-3" />
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <Badge variant="secondary" appearance="light" className="gap-1">
        <KeenIcon icon="loading" className="animate-spin size-3.5" /> {label}: در حال اجرا
      </Badge>
      <Button
        size="sm"
        variant="ghost"
        className="h-6 px-2"
        disabled={cancelMutation.isPending || state === 'active'}
        onClick={() => cancelMutation.mutate()}
        title={state === 'active' ? 'در حال اجراست و قابل لغو نیست' : undefined}
      >
        {state === 'active' ? 'غیرقابل لغو' : cancelMutation.isPending ? 'در حال لغو…' : 'لغو'}
      </Button>
    </div>
  )
}
