'use client'

// تب «استعلام دسته‌ای» پنل مدیر (SHAREHOLDER_REGISTER.md §۵.۴)
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Progress } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Alert, AlertDescription, AlertIcon } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { apiFetch } from '@/lib/api-fetch'
import { useTranslation } from '@/hooks/useTranslation'

interface Preview {
  candidates: number
  alreadyVerified: number
  needIdentity: number
  needMobile: number
  reusable: number
  invalidInput: number
  estimatedProviderCalls: number
}

interface BatchState {
  id: string
  status: 'RUNNING' | 'DONE' | 'CANCELLED'
  total: number
  processed: number
  verified: number
  failed: number
  providerCalls: number
}

export function IdentityBatchPanel() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [preview, setPreview] = useState<Preview | null>(null)
  const [batch, setBatch] = useState<BatchState | null>(null)
  const [stoppedReason, setStoppedReason] = useState<string | null>(null)
  const runningRef = useRef(false)

  const { data: current, isLoading: loadingCurrent } = useQuery<{ success: boolean; data: BatchState | null }>({
    queryKey: ['shares', 'identity-batch', 'current'],
    queryFn: () => apiFetch('/api/shares/identity-batch/current'),
  })

  // ادامهٔ خودکار دستهٔ در حال اجرا بعد از باز کردن دوباره صفحه (§۵.۴)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    if (current?.data && !batch) setBatch(current.data)
  }, [current, batch])

  const previewMutation = useMutation({
    mutationFn: () => apiFetch('/api/shares/identity-batch/preview', { method: 'POST' }),
    onSuccess: (res: any) => setPreview(res.data),
    onError: (e: Error) => toast.error(e.message),
  })

  const createMutation = useMutation({
    mutationFn: () => apiFetch('/api/shares/identity-batch', { method: 'POST' }),
    onSuccess: (res: any) => {
      setPreview(null)
      setStoppedReason(null)
      setBatch({ id: res.data.id, status: res.data.status, total: res.data.total, processed: 0, verified: 0, failed: 0, providerCalls: 0 })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  // حلقهٔ next تا DONE/CANCELLED — صفحه باز بماند، بدون worker (§۵.۴)
  useEffect(() => {
    if (!batch || batch.status !== 'RUNNING' || runningRef.current) return
    runningRef.current = true

    let cancelled = false
    async function step() {
      while (!cancelled) {
        try {
          const res = await apiFetch(`/api/shares/identity-batch/${batch!.id}/next`, { method: 'POST' })
          if (cancelled) return
          const b = res.data.batch as BatchState
          setBatch(b)
          if (res.data.stoppedReason) setStoppedReason(res.data.stoppedReason)
          if (res.data.done || b.status !== 'RUNNING') {
            qc.invalidateQueries({ queryKey: ['shares'] })
            break
          }
        } catch (e: any) {
          if (!cancelled) toast.error(e.message)
          break
        }
      }
      runningRef.current = false
    }
    step()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batch?.id, batch?.status])

  const isRunning = batch?.status === 'RUNNING'
  const percent = batch && batch.total > 0 ? Math.round((batch.processed / batch.total) * 100) : 0

  if (loadingCurrent) return <Card className="p-5"><Skeleton className="h-32 w-full" /></Card>

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('shares.identityBatch.title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!batch && !preview && (
          <>
            <p className="text-sm text-muted-foreground">{t('shares.identityBatch.description')}</p>
            <Button
              variant="primary"
              disabled={previewMutation.isPending}
              onClick={() => previewMutation.mutate()}
              data-testid="identity-batch-preview-button"
            >
              {previewMutation.isPending ? t('shares.identityBatch.previewing') : t('shares.identityBatch.previewButton')}
            </Button>
          </>
        )}

        {!batch && preview && (
          <div className="space-y-4" data-testid="identity-batch-preview-result">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.candidates')}</div><div className="font-mono text-base">{preview.candidates}</div></div>
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.alreadyVerified')}</div><div className="font-mono text-base">{preview.alreadyVerified}</div></div>
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.needIdentity')}</div><div className="font-mono text-base">{preview.needIdentity}</div></div>
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.needMobile')}</div><div className="font-mono text-base">{preview.needMobile}</div></div>
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.reusable')}</div><div className="font-mono text-base">{preview.reusable}</div></div>
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.invalidInput')}</div><div className="font-mono text-base">{preview.invalidInput}</div></div>
            </div>
            <Alert variant="info">
              <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
              <AlertDescription>
                {t('shares.identityBatch.estimatedCalls')}<strong>{preview.estimatedProviderCalls}</strong>
              </AlertDescription>
            </Alert>
            <div className="flex gap-2.5">
              <Button variant="outline" onClick={() => setPreview(null)}>{t('shares.identityBatch.cancelButton')}</Button>
              <Button
                variant="primary"
                disabled={createMutation.isPending}
                onClick={() => createMutation.mutate()}
                data-testid="identity-batch-start-button"
              >
                {createMutation.isPending ? t('shares.identityBatch.starting') : t('shares.identityBatch.startButton')}
              </Button>
            </div>
          </div>
        )}

        {batch && (
          <div className="space-y-3" data-testid="identity-batch-progress">
            <div className="flex items-center justify-between text-sm">
              <span>{t('shares.identityBatch.progressLabel', { processed: batch.processed.toLocaleString('fa-IR'), total: batch.total.toLocaleString('fa-IR') })}</span>
              <span className="text-muted-foreground">
                {isRunning ? t('shares.identityBatch.statusRunning') : batch.status === 'DONE' ? t('shares.identityBatch.statusDone') : t('shares.identityBatch.statusCancelled')}
              </span>
            </div>
            <Progress value={percent} />
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.verified')}</div><div className="font-mono text-base text-success">{batch.verified}</div></div>
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.failed')}</div><div className="font-mono text-base text-destructive">{batch.failed}</div></div>
              <div className="rounded-md border border-dashed border-input p-3"><div className="text-muted-foreground">{t('shares.identityBatch.providerCalls')}</div><div className="font-mono text-base">{batch.providerCalls}</div></div>
            </div>
            {stoppedReason && (
              <Alert variant="destructive">
                <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
                <AlertDescription>{t('shares.identityBatch.stopped', { reason: stoppedReason })}</AlertDescription>
              </Alert>
            )}
            {!isRunning && (
              <Button
                variant="outline"
                onClick={() => { setBatch(null); setStoppedReason(null); qc.invalidateQueries({ queryKey: ['shares', 'identity-batch', 'current'] }) }}
              >
                {t('shares.identityBatch.closeReportButton')}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
