'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button, Card, CardContent, CardHeader, CardHeading, KeenIcon } from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import type { KalapixEnqueueResult, KalapixJobRef } from '@/lib/types'
import { JobProgress } from './job-progress'

function formatImportWecoboxResult(returnvalue: unknown): string {
  const rv = returnvalue as { wecoboxNodes?: number; customNodes?: number } | null
  if (!rv) return ''
  return `گره‌های wecobox: ${rv.wecoboxNodes ?? 0} — گره‌های سفارشی: ${rv.customNodes ?? 0}`
}

export function TaxonomyCard() {
  const [job, setJob] = useState<KalapixJobRef | null>(null)

  const importMutation = useMutation({
    mutationFn: () =>
      kalapixRequest<KalapixEnqueueResult>('taxonomy/import-wecobox', { method: 'POST' }),
    onSuccess: (result) => {
      if (result.jobId) {
        setJob({ jobId: result.jobId, queue: result.queue })
        toast.success('واردکردن تاکسونومی wecobox در صف قرار گرفت')
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <Card>
      <CardHeader>
        <CardHeading>تاکسونومی</CardHeading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-4">
        <p className="text-sm text-muted-foreground">
          بازخوانی درخت دسته‌بندی wecobox.com و به‌روزرسانی تاکسونومی مشترک بین همه‌ی فروشگاه‌ها. این عملیات
          سراسری است (مختص یک فروشگاه نیست) و ممکن است چند دقیقه طول بکشد — طبیعی است که در حال اجرا بماند.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={importMutation.isPending || !!job}
            onClick={() => importMutation.mutate()}
          >
            <KeenIcon icon="category" /> بازخوانی تاکسونومی wecobox
          </Button>
        </div>
        {job && (
          <JobProgress
            job={job}
            label="واردکردن تاکسونومی"
            formatResult={formatImportWecoboxResult}
            onRetry={() => {
              setJob(null)
              importMutation.mutate()
            }}
            onDismiss={() => setJob(null)}
          />
        )}
      </CardContent>
    </Card>
  )
}
