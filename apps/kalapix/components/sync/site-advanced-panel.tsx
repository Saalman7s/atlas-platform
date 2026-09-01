'use client'

import { forwardRef, useImperativeHandle, useState, type ReactNode } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Input,
  KeenIcon,
  Switch,
} from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import type {
  KalapixCancelSyncResult,
  KalapixCategorizationCoverage,
  KalapixEnqueueResult,
  KalapixJobRef,
  KalapixPlanWcSync,
} from '@/lib/types'
import { JobProgress } from './job-progress'

type TriggerKey =
  | 'fetchWpIds'
  | 'mapCategories'
  | 'categorizeProducts'
  | 'syncCategoryTree'
  | 'imageFetch'
  | 'snappFetch'
  | 'wecoboxBulkApproval'

const TRIGGER_LABELS: Record<TriggerKey, string> = {
  fetchWpIds: 'تطبیق شناسه ووکامرس',
  mapCategories: 'نگاشت دسته‌بندی‌ها',
  categorizeProducts: 'دسته‌بندی محصولات',
  syncCategoryTree: 'همگام‌سازی درخت دسته‌بندی',
  imageFetch: 'دریافت تصویر',
  snappFetch: 'دریافت از اسنپ',
  wecoboxBulkApproval: 'تأیید گروهی wecobox',
}

function formatFetchWpIds(rv: unknown): string {
  const r = rv as { matched?: number; notFound?: number } | null
  if (!r) return ''
  return `مطابقت‌یافته: ${r.matched ?? 0} — یافت‌نشده: ${r.notFound ?? 0}`
}

function formatMapCategories(rv: unknown): ReactNode {
  const r = rv as { mapped?: number; unmapped?: string[] } | null
  if (!r) return null
  return (
    <div className="flex flex-col gap-0.5">
      <span>
        نگاشت‌شده: {r.mapped ?? 0} — نگاشت‌نشده: {r.unmapped?.length ?? 0}
      </span>
      {r.unmapped && r.unmapped.length > 0 && (
        <details>
          <summary className="cursor-pointer text-primary">نمایش دسته‌های نگاشت‌نشده</summary>
          <div className="mt-1 max-h-32 overflow-y-auto rounded border bg-muted/40 p-2 text-[11px]">
            {r.unmapped.join('، ')}
          </div>
        </details>
      )}
    </div>
  )
}

function formatCategorizeProducts(rv: unknown): ReactNode {
  const r = rv as {
    checked?: number
    sourceMatched?: number
    categorized?: number
    noCategoryData?: number
    noWcMap?: number
    failed?: number
    bySource?: Record<string, number>
  } | null
  if (!r) return null
  return (
    <div className="flex flex-col gap-0.5">
      <span>
        بررسی‌شده: {r.checked ?? 0} — دسته‌بندی‌شده: {r.categorized ?? 0} — ناموفق: {r.failed ?? 0}
      </span>
      <span>
        بدون داده دسته: {r.noCategoryData ?? 0} — بدون نگاشت ووکامرس: {r.noWcMap ?? 0}
      </span>
      {r.bySource && Object.keys(r.bySource).length > 0 && (
        <span>
          به تفکیک منبع: {Object.entries(r.bySource).map(([k, v]) => `${k}: ${v}`).join('، ')}
        </span>
      )}
    </div>
  )
}

function formatSyncCategoryTree(rv: unknown): ReactNode {
  const r = rv as { created?: number; reused?: number; failed?: number; notes?: string[] } | null
  if (!r) return null
  return (
    <div className="flex flex-col gap-0.5">
      <span>
        ایجادشده: {r.created ?? 0} — استفاده‌شده: {r.reused ?? 0} — ناموفق: {r.failed ?? 0}
      </span>
      {r.notes && r.notes.length > 0 && (
        <details>
          <summary className="cursor-pointer text-primary">یادداشت‌ها ({r.notes.length})</summary>
          <div className="mt-1 max-h-32 overflow-y-auto rounded border bg-muted/40 p-2 text-[11px]">
            {r.notes.map((n, i) => (
              <div key={i}>{n}</div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

function formatImageFetch(rv: unknown): string {
  const r = rv as
    | { total?: number; wecoboxApproved?: number; wecoboxFailed?: number; queued?: number; notFound?: number }
    | null
  if (!r) return ''
  return `کل: ${r.total ?? 0} — تأییدشده wecobox: ${r.wecoboxApproved ?? 0} — ناموفق: ${r.wecoboxFailed ?? 0} — در صف: ${r.queued ?? 0}${
    r.notFound !== undefined ? ` — یافت‌نشد: ${r.notFound}` : ''
  }`
}

function formatSnappFetch(rv: unknown): string {
  const r = rv as { total?: number; matched?: number; notFound?: number; error?: string } | null
  if (!r) return ''
  return `کل: ${r.total ?? 0} — مطابقت‌یافته: ${r.matched ?? 0} — یافت‌نشد: ${r.notFound ?? 0}${
    r.error ? ` — خطا: ${r.error}` : ''
  }`
}

function formatWecoboxBulkApproval(rv: unknown): string {
  const r = rv as { total?: number; approved?: number; skipped?: number } | null
  if (!r) return ''
  return `کل: ${r.total ?? 0} — تأییدشده: ${r.approved ?? 0} — ردشده: ${r.skipped ?? 0}`
}

function LiveWriteBadge() {
  return (
    <Badge variant="warning" appearance="light" className="shrink-0 gap-1">
      <KeenIcon icon="shield-tick" className="size-3" /> نوشتن روی سایت زنده
    </Badge>
  )
}

export interface SiteAdvancedPanelHandle {
  triggerFetchWpIds: () => void
}

export const SiteAdvancedPanel = forwardRef<SiteAdvancedPanelHandle, { siteId: number }>(function SiteAdvancedPanel(
  { siteId },
  ref,
) {
  const [open, setOpen] = useState(false)
  const [jobs, setJobs] = useState<Partial<Record<TriggerKey, KalapixJobRef>>>({})
  const [categorizeLimit, setCategorizeLimit] = useState('')
  const [categorizeConfirmOpen, setCategorizeConfirmOpen] = useState(false)
  const [syncTreeConfirmOpen, setSyncTreeConfirmOpen] = useState(false)
  const [imageMaxProducts, setImageMaxProducts] = useState('')
  const [imageForce, setImageForce] = useState(false)
  const [imageIranianOnly, setImageIranianOnly] = useState(false)
  const [snappLimit, setSnappLimit] = useState('')
  const [wecoboxLimit, setWecoboxLimit] = useState('')

  const trackJob = (key: TriggerKey, result: KalapixEnqueueResult) => {
    if (result.jobId) {
      setJobs((prev) => ({ ...prev, [key]: { jobId: result.jobId!, queue: result.queue } }))
    }
  }
  const clearJob = (key: TriggerKey) => {
    setJobs((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const planQuery = useQuery({
    queryKey: ['kalapix', 'site', siteId, 'plan-wc-sync'],
    queryFn: () => kalapixRequest<KalapixPlanWcSync>(`sites/${siteId}/sync/plan-wc-sync`),
    enabled: open,
  })

  const coverageQuery = useQuery({
    queryKey: ['kalapix', 'site', siteId, 'categorization-coverage'],
    queryFn: () => kalapixRequest<KalapixCategorizationCoverage>(`sites/${siteId}/sync/categorization-coverage`),
    enabled: open,
  })

  const fetchWpIdsMutation = useMutation({
    mutationFn: () => kalapixRequest<KalapixEnqueueResult>(`sites/${siteId}/sync/fetch-wp-ids`, { method: 'POST' }),
    onSuccess: (r) => {
      trackJob('fetchWpIds', r)
      toast.success('تطبیق شناسه ووکامرس در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const mapCategoriesMutation = useMutation({
    mutationFn: () => kalapixRequest<KalapixEnqueueResult>(`sites/${siteId}/sync/map-categories`, { method: 'POST' }),
    onSuccess: (r) => {
      trackJob('mapCategories', r)
      toast.success('نگاشت دسته‌بندی‌ها در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const categorizeMutation = useMutation({
    mutationFn: (limit: number) =>
      kalapixRequest<KalapixEnqueueResult>(`sites/${siteId}/sync/categorize-products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit }),
      }),
    onSuccess: (r) => {
      trackJob('categorizeProducts', r)
      toast.success('دسته‌بندی محصولات در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const syncTreeMutation = useMutation({
    mutationFn: () =>
      kalapixRequest<KalapixEnqueueResult>(`sites/${siteId}/sync/sync-category-tree`, { method: 'POST' }),
    onSuccess: (r) => {
      trackJob('syncCategoryTree', r)
      toast.success('همگام‌سازی درخت دسته‌بندی در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const imageFetchMutation = useMutation({
    mutationFn: (body: { maxProducts: number; force: boolean; iranianOnly: boolean }) =>
      kalapixRequest<KalapixEnqueueResult>(`sites/${siteId}/sync/image-fetch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    onSuccess: (r) => {
      trackJob('imageFetch', r)
      toast.success('دریافت تصویر در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const snappFetchMutation = useMutation({
    mutationFn: (limit: number) =>
      kalapixRequest<KalapixEnqueueResult>(`sites/${siteId}/sync/snapp-fetch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit }),
      }),
    onSuccess: (r) => {
      trackJob('snappFetch', r)
      toast.success('دریافت از اسنپ در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const wecoboxApprovalMutation = useMutation({
    mutationFn: (limit: number) =>
      kalapixRequest<KalapixEnqueueResult>(`sites/${siteId}/sync/wecobox-bulk-approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit }),
      }),
    onSuccess: (r) => {
      trackJob('wecoboxBulkApproval', r)
      toast.success('تأیید گروهی wecobox در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const cancelPendingMutation = useMutation({
    mutationFn: () => kalapixRequest<KalapixCancelSyncResult>(`sites/${siteId}/sync/cancel`, { method: 'POST' }),
    onSuccess: (r) => {
      const parts: string[] = []
      if (r.cancelled.length) parts.push(`لغوشده: ${r.cancelled.join('، ')}`)
      if (r.stillRunning.length) parts.push(`در حال اجرا (غیرقابل لغو): ${r.stillRunning.join('، ')}`)
      if (r.alreadyFinished.length) parts.push(`قبلاً تمام‌شده: ${r.alreadyFinished.join('، ')}`)
      if (parts.length === 0) toast.success('عملیات در حال انتظاری یافت نشد')
      else toast.success(parts.join(' | '))
    },
    onError: (error: Error) => toast.error(error.message),
  })

  useImperativeHandle(ref, () => ({
    triggerFetchWpIds: () => {
      setOpen(true)
      fetchWpIdsMutation.mutate()
    },
  }))

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-3">
      <CollapsibleTrigger asChild>
        <Button size="sm" variant="ghost" className="w-fit gap-1.5">
          <KeenIcon icon={open ? 'up' : 'down'} className="size-3" />
          عملیات پیشرفته
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 rounded-lg border p-3">
          <p className="text-sm font-medium">ووکامرس و دسته‌بندی</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={fetchWpIdsMutation.isPending || !!jobs.fetchWpIds}
              onClick={() => fetchWpIdsMutation.mutate()}
            >
              تطبیق شناسه ووکامرس
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={mapCategoriesMutation.isPending || !!jobs.mapCategories}
              onClick={() => mapCategoriesMutation.mutate()}
            >
              نگاشت دسته‌بندی‌ها
            </Button>
          </div>
          {jobs.fetchWpIds && (
            <JobProgress
              job={jobs.fetchWpIds}
              label={TRIGGER_LABELS.fetchWpIds}
              formatResult={formatFetchWpIds}
              onRetry={() => fetchWpIdsMutation.mutate()}
              onDismiss={() => clearJob('fetchWpIds')}
            />
          )}
          {jobs.mapCategories && (
            <JobProgress
              job={jobs.mapCategories}
              label={TRIGGER_LABELS.mapCategories}
              formatResult={formatMapCategories}
              onRetry={() => mapCategoriesMutation.mutate()}
              onDismiss={() => clearJob('mapCategories')}
            />
          )}

          <div className="border-t pt-2 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium">دسته‌بندی محصولات</p>
                <p className="text-xs text-muted-foreground">
                  تنظیم دسته‌بندی واقعی محصولات روی ووکامرس زنده، بر اساس بارکد
                </p>
              </div>
              <LiveWriteBadge />
            </div>
            {coverageQuery.data && (
              <p className="text-xs text-muted-foreground">
                واجد شرایط: {coverageQuery.data.eligible} — قبلاً مشخص‌شده: {coverageQuery.data.alreadyResolved} —
                قابل نگاشت: {coverageQuery.data.mappable}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="number"
                min={0}
                placeholder="بدون محدودیت"
                value={categorizeLimit}
                onChange={(e) => setCategorizeLimit(e.target.value)}
                className="w-32"
              />
              <Button
                size="sm"
                variant="outline"
                disabled={categorizeMutation.isPending || !!jobs.categorizeProducts}
                onClick={() => setCategorizeConfirmOpen(true)}
              >
                دسته‌بندی محصولات
              </Button>
            </div>
            {jobs.categorizeProducts && (
              <JobProgress
                job={jobs.categorizeProducts}
                label={TRIGGER_LABELS.categorizeProducts}
                formatResult={formatCategorizeProducts}
                onDismiss={() => clearJob('categorizeProducts')}
              />
            )}
          </div>

          <div className="border-t pt-2 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium">همگام‌سازی درخت دسته‌بندی</p>
                <p className="text-xs text-muted-foreground">
                  ایجاد دسته‌های ناموجود تاکسونومی به‌صورت دسته‌ی جدید در ووکامرس (فقط افزودن، چیزی حذف/جابه‌جا
                  نمی‌شود)
                </p>
              </div>
              <LiveWriteBadge />
            </div>
            {planQuery.data && (
              <p className="text-xs text-muted-foreground">
                کل گره‌ها: {planQuery.data.totalNodes} — نگاشت‌شده: {planQuery.data.alreadyMapped} — ایجادشدنی:{' '}
                {planQuery.data.toCreate}
              </p>
            )}
            <Button
              size="sm"
              variant="outline"
              className="w-fit"
              disabled={syncTreeMutation.isPending || !!jobs.syncCategoryTree}
              onClick={() => setSyncTreeConfirmOpen(true)}
            >
              همگام‌سازی درخت دسته‌بندی
            </Button>
            {jobs.syncCategoryTree && (
              <JobProgress
                job={jobs.syncCategoryTree}
                label={TRIGGER_LABELS.syncCategoryTree}
                formatResult={formatSyncCategoryTree}
                onDismiss={() => clearJob('syncCategoryTree')}
              />
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-lg border p-3">
          <p className="text-sm font-medium">دریافت تصویر</p>

          <div className="flex flex-wrap items-center gap-3">
            <Input
              type="number"
              min={0}
              placeholder="بدون محدودیت"
              value={imageMaxProducts}
              onChange={(e) => setImageMaxProducts(e.target.value)}
              className="w-32"
            />
            <label className="flex items-center gap-1.5 text-xs">
              <Switch checked={imageForce} onCheckedChange={setImageForce} /> دریافت مجدد حتی اگر قبلاً تلاش شده
            </label>
            <label className="flex items-center gap-1.5 text-xs">
              <Switch checked={imageIranianOnly} onCheckedChange={setImageIranianOnly} /> فقط منابع ایرانی (بدون
              گوگل)
            </label>
            <Button
              size="sm"
              variant="outline"
              disabled={imageFetchMutation.isPending || !!jobs.imageFetch}
              onClick={() =>
                imageFetchMutation.mutate({
                  maxProducts: imageMaxProducts ? Number(imageMaxProducts) : 0,
                  force: imageForce,
                  iranianOnly: imageIranianOnly,
                })
              }
            >
              دریافت تصویر
            </Button>
          </div>
          {jobs.imageFetch && (
            <JobProgress
              job={jobs.imageFetch}
              label={TRIGGER_LABELS.imageFetch}
              formatResult={formatImageFetch}
              onDismiss={() => clearJob('imageFetch')}
            />
          )}

          <div className="border-t pt-2 flex flex-wrap items-center gap-2">
            <Input
              type="number"
              min={0}
              placeholder="بدون محدودیت"
              value={snappLimit}
              onChange={(e) => setSnappLimit(e.target.value)}
              className="w-32"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={snappFetchMutation.isPending || !!jobs.snappFetch}
              onClick={() => snappFetchMutation.mutate(snappLimit ? Number(snappLimit) : 0)}
            >
              دریافت از اسنپ
            </Button>
          </div>
          {jobs.snappFetch && (
            <JobProgress
              job={jobs.snappFetch}
              label={TRIGGER_LABELS.snappFetch}
              formatResult={formatSnappFetch}
              onDismiss={() => clearJob('snappFetch')}
            />
          )}

          <div className="border-t pt-2 flex flex-wrap items-center gap-2">
            <Input
              type="number"
              min={0}
              placeholder="بدون محدودیت"
              value={wecoboxLimit}
              onChange={(e) => setWecoboxLimit(e.target.value)}
              className="w-32"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={wecoboxApprovalMutation.isPending || !!jobs.wecoboxBulkApproval}
              onClick={() => wecoboxApprovalMutation.mutate(wecoboxLimit ? Number(wecoboxLimit) : 0)}
            >
              تأیید گروهی wecobox
            </Button>
          </div>
          {jobs.wecoboxBulkApproval && (
            <JobProgress
              job={jobs.wecoboxBulkApproval}
              label={TRIGGER_LABELS.wecoboxBulkApproval}
              formatResult={formatWecoboxBulkApproval}
              onDismiss={() => clearJob('wecoboxBulkApproval')}
            />
          )}
        </div>

        <Button
          size="sm"
          variant="ghost"
          className="w-fit gap-1.5 text-muted-foreground"
          disabled={cancelPendingMutation.isPending}
          onClick={() => cancelPendingMutation.mutate()}
        >
          <KeenIcon icon="cross" className="size-3" /> لغو عملیات‌های در حال انتظار
        </Button>
      </CollapsibleContent>

      <AlertDialog open={categorizeConfirmOpen} onOpenChange={setCategorizeConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأیید نوشتن روی ووکامرس زنده</AlertDialogTitle>
            <AlertDialogDescription>
              این عملیات دسته‌بندی واقعی{' '}
              {categorizeLimit ? `حداکثر ${categorizeLimit} محصول` : 'همه‌ی محصولات واجد شرایط'} را روی فروشگاه
              ووکامرس زنده تنظیم می‌کند. این عمل قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                categorizeMutation.mutate(categorizeLimit ? Number(categorizeLimit) : 0)
                setCategorizeConfirmOpen(false)
              }}
            >
              تأیید و اجرا
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={syncTreeConfirmOpen} onOpenChange={setSyncTreeConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأیید نوشتن روی ووکامرس زنده</AlertDialogTitle>
            <AlertDialogDescription>
              این عملیات{' '}
              {planQuery.data ? `حدود ${planQuery.data.toCreate} دسته‌بندی جدید` : 'دسته‌بندی‌های ناموجود'} را در
              فروشگاه ووکامرس زنده ایجاد می‌کند (فقط افزودن). این عمل قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                syncTreeMutation.mutate()
                setSyncTreeConfirmOpen(false)
              }}
            >
              تأیید و اجرا
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Collapsible>
  )
})
