'use client'

import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Input,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import { toJalaliDateTime } from '@atlas/persian-date'
import type {
  KalapixEnqueueResult,
  KalapixJobRef,
  KalapixLogEntry,
  KalapixSite,
  KalapixSiteTestResult,
  KalapixSyncPreview,
} from '@/lib/types'
import { JobProgress } from '@/components/sync/job-progress'
import { SiteAdvancedPanel, type SiteAdvancedPanelHandle } from '@/components/sync/site-advanced-panel'
import { TaxonomyCard } from '@/components/sync/taxonomy-card'

type SiteFormState = {
  name: string
  domain: string
  wpUrl: string
  wcKey: string
  wcSecret: string
  wpUser: string
  wpAppPassword: string
  skuSource: string
}

const EMPTY_FORM: SiteFormState = {
  name: '',
  domain: '',
  wpUrl: '',
  wcKey: '',
  wcSecret: '',
  wpUser: '',
  wpAppPassword: '',
  skuSource: 'code',
}

const SYNC_STATUS_LABELS: Record<string, string> = {
  pending: 'در انتظار',
  outdated: 'قدیمی',
  failed: 'ناموفق',
  timeout: 'timeout',
  no_image: 'بدون تصویر verified',
  uploaded: 'همگام‌شده',
  has_image: 'قبلاً روی ووکامرس',
  not_in_wc: 'خارج از ووکامرس',
}

const LOG_STATUS_VARIANT: Record<string, 'success' | 'destructive' | 'warning' | 'secondary'> = {
  ok: 'success',
  fail: 'destructive',
  partial: 'warning',
}

function PasswordInput({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pe-9"
      />
      <button
        type="button"
        className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        onClick={() => setVisible((v) => !v)}
        tabIndex={-1}
      >
        <KeenIcon icon={visible ? 'eye-slash' : 'eye'} className="text-sm" />
      </button>
    </div>
  )
}

function SetupGuideDialog({ kind }: { kind: 'wc' | 'wp' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="text-xs text-primary hover:underline w-fit"
        onClick={() => setOpen(true)}
      >
        راهنمای دریافت
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {kind === 'wc' ? 'دریافت کلید WooCommerce REST API' : 'دریافت WordPress Application Password'}
            </DialogTitle>
          </DialogHeader>
          {kind === 'wc' ? (
            <ol className="flex flex-col gap-2 text-sm list-decimal list-inside">
              <li>در پیشخوان وردپرس به مسیر «ووکامرس ← تنظیمات ← پیشرفته ← REST API» بروید.</li>
              <li>روی «افزودن کلید» بزنید، یک توضیح دلخواه بنویسید و کاربر را انتخاب کنید.</li>
              <li>سطح دسترسی را روی «خواندن/نوشتن» (Read/Write) قرار دهید تا سفارش‌ها/دسته‌ها هم قابل‌نوشتن باشند.</li>
              <li>پس از ساخت، Consumer Key و Consumer Secret فقط همان‌جا نمایش داده می‌شوند — همان لحظه کپی و اینجا وارد کنید.</li>
            </ol>
          ) : (
            <ol className="flex flex-col gap-2 text-sm list-decimal list-inside">
              <li>در پیشخوان وردپرس به «کاربران ← پروفایل شما» بروید (یا کاربر مربوط به این فروشگاه).</li>
              <li>در بخش «Application Passwords» یک نام دلخواه (مثلاً kalapix) بنویسید و «افزودن» را بزنید.</li>
              <li>رمز نمایش‌داده‌شده را همان لحظه کپی کنید — بعد از بستن صفحه دیگر قابل‌مشاهده نیست.</li>
              <li>نام کاربری وردپرس (نه ایمیل) را در فیلد «نام کاربری وردپرس» وارد کنید.</li>
            </ol>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              متوجه شدم
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function SiteFormFields({ form, onChange }: { form: SiteFormState; onChange: (patch: Partial<SiteFormState>) => void }) {
  const [testConnectionResult, setTestConnectionResult] = useState<KalapixSiteTestResult | null>(null)

  const testConnectionMutation = useMutation({
    mutationFn: () =>
      kalapixRequest<KalapixSiteTestResult>('sites/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wpUrl: form.wpUrl,
          wcKey: form.wcKey || undefined,
          wcSecret: form.wcSecret || undefined,
          wpUser: form.wpUser || undefined,
          wpAppPassword: form.wpAppPassword || undefined,
        }),
      }),
    onSuccess: (result) => {
      setTestConnectionResult(result)
      if (result.wc.ok || result.wp.ok) toast.success('نتیجه تست دریافت شد')
      else toast.error('اتصال ناموفق بود')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label>نام فروشگاه</Label>
          <Input value={form.name} onChange={(e) => onChange({ name: e.target.value })} placeholder="اکسیژن" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>دامنه</Label>
          <Input value={form.domain} onChange={(e) => onChange({ domain: e.target.value })} placeholder="example.com" />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label>آدرس وردپرس</Label>
          <Input value={form.wpUrl} onChange={(e) => onChange({ wpUrl: e.target.value })} placeholder="https://example.com" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label>WooCommerce Consumer Key</Label>
            <SetupGuideDialog kind="wc" />
          </div>
          <Input value={form.wcKey} onChange={(e) => onChange({ wcKey: e.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>WooCommerce Consumer Secret</Label>
          <PasswordInput
            value={form.wcSecret}
            onChange={(value) => onChange({ wcSecret: value })}
            placeholder="برای عدم تغییر خالی بگذارید"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label>نام کاربری وردپرس</Label>
            <SetupGuideDialog kind="wp" />
          </div>
          <Input value={form.wpUser} onChange={(e) => onChange({ wpUser: e.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>WordPress Application Password</Label>
          <PasswordInput
            value={form.wpAppPassword}
            onChange={(value) => onChange({ wpAppPassword: value })}
            placeholder="برای عدم تغییر خالی بگذارید"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>منبع SKU</Label>
          <Select value={form.skuSource} onValueChange={(v) => onChange({ skuSource: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="code">کد کالا</SelectItem>
              <SelectItem value="barcode">بارکد</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div>
          <Button
            size="sm"
            variant="outline"
            type="button"
            disabled={testConnectionMutation.isPending}
            onClick={() => testConnectionMutation.mutate()}
          >
            تست اتصال
          </Button>
        </div>
        {testConnectionResult && (
          <div className="flex flex-col gap-1 text-xs">
            <span className={testConnectionResult.wc.ok ? 'text-success' : 'text-destructive'}>
              WC: {testConnectionResult.wc.msg}
            </span>
            <span className={testConnectionResult.wp.ok ? 'text-success' : 'text-destructive'}>
              WP: {testConnectionResult.wp.msg}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export default function SitesPage() {
  const queryClient = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState<SiteFormState>(EMPTY_FORM)
  const [editSite, setEditSite] = useState<KalapixSite | null>(null)
  const [editForm, setEditForm] = useState<SiteFormState>(EMPTY_FORM)
  const [logSite, setLogSite] = useState<KalapixSite | null>(null)
  const [syncDialogSite, setSyncDialogSite] = useState<KalapixSite | null>(null)
  const [syncSlot, setSyncSlot] = useState('1')
  const [testResults, setTestResults] = useState<Record<number, KalapixSiteTestResult>>({})
  const [siteJobs, setSiteJobs] = useState<Record<number, { sync?: KalapixJobRef; preCheck?: KalapixJobRef }>>({})
  const [lastSyncSlot, setLastSyncSlot] = useState<Record<number, number>>({})
  const fileInputRefs = useRef<Record<number, HTMLInputElement | null>>({})
  const importFileInputRefs = useRef<Record<number, HTMLInputElement | null>>({})
  const advancedPanelRefs = useRef<Record<number, SiteAdvancedPanelHandle | null>>({})

  const clearSiteJob = (id: number, key: 'sync' | 'preCheck') => {
    setSiteJobs((prev) => {
      const site = { ...prev[id] }
      delete site[key]
      return { ...prev, [id]: site }
    })
  }

  const sitesQuery = useQuery({
    queryKey: ['kalapix', 'sites'],
    queryFn: () => kalapixRequest<KalapixSite[]>('sites'),
    refetchInterval: 30_000,
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['kalapix', 'sites'] })

  const siteLogQuery = useQuery({
    queryKey: ['kalapix', 'site-log', logSite?.id],
    queryFn: () => kalapixRequest<KalapixLogEntry[]>(`sites/${logSite!.id}/log`),
    enabled: logSite !== null,
  })

  const syncPreviewQuery = useQuery({
    queryKey: ['kalapix', 'site', syncDialogSite?.id, 'sync-preview', syncSlot],
    queryFn: () =>
      kalapixRequest<KalapixSyncPreview>(`sites/${syncDialogSite!.id}/sync/preview?slot=${syncSlot}`),
    enabled: syncDialogSite !== null,
  })

  const createMutation = useMutation({
    mutationFn: (form: SiteFormState) =>
      kalapixRequest<KalapixSite>('sites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      }),
    onSuccess: () => {
      toast.success('فروشگاه اضافه شد')
      setCreateOpen(false)
      setCreateForm(EMPTY_FORM)
      invalidate()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, form }: { id: number; form: SiteFormState }) =>
      kalapixRequest<KalapixSite>(`sites/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          wcSecret: form.wcSecret || undefined,
          wpAppPassword: form.wpAppPassword || undefined,
        }),
      }),
    onSuccess: () => {
      toast.success('فروشگاه به‌روزرسانی شد')
      setEditSite(null)
      invalidate()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const testMutation = useMutation({
    mutationFn: (id: number) => kalapixRequest<KalapixSiteTestResult>(`sites/${id}/test`, { method: 'POST' }),
    onSuccess: (result, id) => {
      setTestResults((prev) => ({ ...prev, [id]: result }))
      if (result.wc.ok || result.wp.ok) toast.success('نتیجه تست دریافت شد')
      else toast.error('اتصال ناموفق بود')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const syncMutation = useMutation({
    mutationFn: ({ id, slot }: { id: number; slot: number }) =>
      kalapixRequest<KalapixEnqueueResult>(`sites/${id}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot }),
      }),
    onSuccess: (result, { id, slot }) => {
      if (result.jobId) {
        setSiteJobs((prev) => ({ ...prev, [id]: { ...prev[id], sync: { jobId: result.jobId!, queue: result.queue } } }))
      }
      setLastSyncSlot((prev) => ({ ...prev, [id]: slot }))
      toast.success('همگام‌سازی در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const preCheckMutation = useMutation({
    mutationFn: (id: number) =>
      kalapixRequest<KalapixEnqueueResult>(`sites/${id}/sync/pre-check`, { method: 'POST' }),
    onSuccess: (result, id) => {
      if (result.jobId) {
        setSiteJobs((prev) => ({
          ...prev,
          [id]: { ...prev[id], preCheck: { jobId: result.jobId!, queue: result.queue } },
        }))
      }
      toast.success('بررسی تصاویر ووکامرس در صف قرار گرفت')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const outdatedMutation = useMutation({
    mutationFn: (id: number) =>
      kalapixRequest<{ ok: boolean; marked: number }>(`sites/${id}/sync/outdated`, { method: 'POST' }),
    onSuccess: (result) => toast.success(`${result.marked} مورد به‌روزرسانی علامت خورد`),
    onError: (error: Error) => toast.error(error.message),
  })

  const resetTimeoutsMutation = useMutation({
    mutationFn: (id: number) =>
      kalapixRequest<{ ok: boolean; reset: number }>(`sites/${id}/sync/reset-timeouts`, { method: 'POST' }),
    onSuccess: (result) => toast.success(`${result.reset} مورد برای تلاش مجدد بازنشانی شد`),
    onError: (error: Error) => toast.error(error.message),
  })

  const placeholderMutation = useMutation({
    mutationFn: async ({ id, file }: { id: number; file: File }) => {
      const body = new FormData()
      body.append('file', file)
      const response = await fetch(`/api/kalapix/sites/${id}/placeholder`, { method: 'POST', body })
      const payload = (await response.json()) as { ok: boolean; error?: string }
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? 'آپلود ناموفق بود')
      return payload
    },
    onSuccess: () => {
      toast.success('عکس پیش‌فرض تنظیم شد')
      invalidate()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  /**
   * The bundled KalaPix placeholder (public/media/placeholder.png) — carried over
   * from the Python repo's kalapix/assets/placeholder.png, which was the image the
   * `set-placeholder --image` CLI was always pointed at. Kept as a static asset so
   * the flow survives that repo being deleted.
   */
  const defaultPlaceholderMutation = useMutation({
    mutationFn: async (id: number) => {
      const asset = await fetch('/media/placeholder.png')
      if (!asset.ok) throw new Error('فایل پیش‌فرض پیدا نشد')
      const file = new File([await asset.blob()], 'placeholder.png', { type: 'image/png' })
      return placeholderMutation.mutateAsync({ id, file })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const importExcelMutation = useMutation({
    mutationFn: async ({ id, file }: { id: number; file: File }) => {
      const body = new FormData()
      body.append('file', file)
      const response = await fetch(`/api/kalapix/sites/${id}/import`, { method: 'POST', body })
      const payload = (await response.json()) as
        | { error: string }
        | { added: number; updated: number; skipped: number; errors: string[] }
      if (!response.ok || 'error' in payload) throw new Error('error' in payload ? payload.error : 'وارد کردن ناموفق بود')
      return payload
    },
    onSuccess: (result, { id }) => {
      toast.success(`اکسل وارد شد: ${result.added} جدید، ${result.updated} به‌روزرسانی${result.errors.length ? `، ${result.errors.length} خطا` : ''}`)
      invalidate()
      if (result.added > 0) {
        advancedPanelRefs.current[id]?.triggerFetchWpIds()
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const openEdit = (site: KalapixSite) => {
    setEditSite(site)
    setEditForm({
      name: site.name,
      domain: site.domain,
      wpUrl: site.wpUrl,
      wcKey: site.wcKey,
      wcSecret: '',
      wpUser: site.wpUser,
      wpAppPassword: '',
      skuSource: site.skuSource,
    })
  }

  return (
    <div className="container-fixed flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardHeading>فروشگاه‌ها</CardHeading>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <KeenIcon icon="plus" /> افزودن فروشگاه
          </Button>
        </CardHeader>
        <CardContent>
          {sitesQuery.isLoading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-lg" />
              ))}
            </div>
          ) : sitesQuery.isError ? (
            <EmptyState title="دریافت فروشگاه‌ها ناموفق بود" description="لطفاً بعداً دوباره تلاش کنید." />
          ) : (sitesQuery.data?.length ?? 0) === 0 ? (
            <EmptyState title="هنوز فروشگاهی اضافه نشده" />
          ) : (
            <div className="flex flex-col gap-4">
              {sitesQuery.data!.map((site) => {
                const result = testResults[site.id]
                return (
                  <Card key={site.id}>
                    <CardContent className="flex flex-col gap-3 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">{site.name}</span>
                          <span className="text-sm text-muted-foreground">{site.domain}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge variant={site.wcKey ? 'success' : 'secondary'} className="text-[10px]">
                            WooCommerce {site.wcKey ? 'تنظیم شده' : 'تنظیم نشده'}
                          </Badge>
                          <Badge variant={site.wpUser ? 'success' : 'secondary'} className="text-[10px]">
                            WordPress {site.wpUser ? 'تنظیم شده' : 'تنظیم نشده'}
                          </Badge>
                        </div>
                      </div>

                      {result && (
                        <div className="flex flex-col gap-1 text-xs">
                          <span className={result.wc.ok ? 'text-success' : 'text-destructive'}>WC: {result.wc.msg}</span>
                          <span className={result.wp.ok ? 'text-success' : 'text-destructive'}>WP: {result.wp.msg}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" variant="outline" disabled={testMutation.isPending} onClick={() => testMutation.mutate(site.id)}>
                          تست اتصال
                        </Button>
                        <Button
                          size="sm"
                          disabled={syncMutation.isPending}
                          onClick={() => {
                            setSyncSlot(String(lastSyncSlot[site.id] ?? 1))
                            setSyncDialogSite(site)
                          }}
                        >
                          همگام‌سازی
                        </Button>
                        <Button size="sm" variant="outline" disabled={preCheckMutation.isPending} onClick={() => preCheckMutation.mutate(site.id)}>
                          بررسی ووکامرس
                        </Button>
                        <Button size="sm" variant="outline" disabled={outdatedMutation.isPending} onClick={() => outdatedMutation.mutate(site.id)}>
                          علامت‌گذاری قدیمی‌ها
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={resetTimeoutsMutation.isPending}
                          onClick={() => resetTimeoutsMutation.mutate(site.id)}
                        >
                          بازنشانی timeout
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={placeholderMutation.isPending}
                          onClick={() => fileInputRefs.current[site.id]?.click()}
                        >
                          عکس پیش‌فرض
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={placeholderMutation.isPending}
                          onClick={() => defaultPlaceholderMutation.mutate(site.id)}
                        >
                          پیش‌فرض کالاپیکس
                        </Button>
                        <input
                          ref={(el) => {
                            fileInputRefs.current[site.id] = el
                          }}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) placeholderMutation.mutate({ id: site.id, file })
                            e.target.value = ''
                          }}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={importExcelMutation.isPending}
                          onClick={() => importFileInputRefs.current[site.id]?.click()}
                        >
                          وارد کردن اکسل فروشگاه
                        </Button>
                        <input
                          ref={(el) => {
                            importFileInputRefs.current[site.id] = el
                          }}
                          type="file"
                          accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) importExcelMutation.mutate({ id: site.id, file })
                            e.target.value = ''
                          }}
                        />
                        <Button size="sm" variant="ghost" onClick={() => setLogSite(site)}>
                          <KeenIcon icon="note-2" /> لاگ
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(site)}>
                          ویرایش
                        </Button>
                      </div>

                      {(siteJobs[site.id]?.sync || siteJobs[site.id]?.preCheck) && (
                        <div className="flex flex-col gap-1.5">
                          {siteJobs[site.id]?.sync && (
                            <JobProgress
                              job={siteJobs[site.id]!.sync!}
                              label="همگام‌سازی"
                              onRetry={() => syncMutation.mutate({ id: site.id, slot: lastSyncSlot[site.id] ?? 1 })}
                              onDismiss={() => clearSiteJob(site.id, 'sync')}
                            />
                          )}
                          {siteJobs[site.id]?.preCheck && (
                            <JobProgress
                              job={siteJobs[site.id]!.preCheck!}
                              label="بررسی ووکامرس"
                              onRetry={() => preCheckMutation.mutate(site.id)}
                              onDismiss={() => clearSiteJob(site.id, 'preCheck')}
                            />
                          )}
                        </div>
                      )}

                      <SiteAdvancedPanel
                        ref={(handle) => {
                          advancedPanelRefs.current[site.id] = handle
                        }}
                        siteId={site.id}
                      />
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <TaxonomyCard />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>افزودن فروشگاه</DialogTitle>
          </DialogHeader>
          <SiteFormFields form={createForm} onChange={(patch) => setCreateForm((prev) => ({ ...prev, ...patch }))} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              انصراف
            </Button>
            <Button disabled={createMutation.isPending} onClick={() => createMutation.mutate(createForm)}>
              افزودن
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editSite} onOpenChange={(open) => !open && setEditSite(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ویرایش {editSite?.name}</DialogTitle>
          </DialogHeader>
          <SiteFormFields form={editForm} onChange={(patch) => setEditForm((prev) => ({ ...prev, ...patch }))} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditSite(null)}>
              انصراف
            </Button>
            <Button
              disabled={updateMutation.isPending}
              onClick={() => editSite && updateMutation.mutate({ id: editSite.id, form: editForm })}
            >
              ذخیره
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!logSite} onOpenChange={(open) => !open && setLogSite(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>لاگ عملیات {logSite?.name}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
            {siteLogQuery.isLoading ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-lg" />
                ))}
              </div>
            ) : siteLogQuery.isError ? (
              <EmptyState title="دریافت لاگ ناموفق بود" description="لطفاً بعداً دوباره تلاش کنید." />
            ) : (siteLogQuery.data?.length ?? 0) === 0 ? (
              <EmptyState title="لاگی ثبت نشده است" />
            ) : (
              siteLogQuery.data!.map((log) => (
                <div key={log.id} className="flex flex-col gap-1 border-b border-border last:border-0 pb-2 last:pb-0 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-mono">{log.action}</span>
                      {log.target && <span className="text-xs text-muted-foreground">{log.target}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={LOG_STATUS_VARIANT[log.status] ?? 'secondary'} className="text-[10px]">
                        {log.status}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{toJalaliDateTime(log.createdAt)}</span>
                    </div>
                  </div>
                  {log.details && <span className="text-xs text-muted-foreground break-all">{log.details}</span>}
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLogSite(null)}>
              بستن
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!syncDialogSite} onOpenChange={(open) => !open && setSyncDialogSite(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأیید همگام‌سازی {syncDialogSite?.name}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-3 text-sm">
                <div className="flex flex-col gap-1.5">
                  <Label>اسلات تصویر</Label>
                  <Select value={syncSlot} onValueChange={setSyncSlot}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">۱ (تصویر اصلی)</SelectItem>
                      <SelectItem value="2">۲ (تصویر دوم)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {syncPreviewQuery.isLoading ? (
                  <Skeleton className="h-16 w-full" />
                ) : syncPreviewQuery.isError ? (
                  <span className="text-destructive">پیش‌نمایش دریافت نشد.</span>
                ) : syncPreviewQuery.data ? (
                  <div className="flex flex-col gap-1.5">
                    <span>
                      از <strong>{syncPreviewQuery.data.total}</strong> محصول این فروشگاه،{' '}
                      <strong className="text-warning">{syncPreviewQuery.data.toEnqueue}</strong> مورد روی
                      ووکامرس زنده نوشته خواهد شد ({syncPreviewQuery.data.skipped} مورد چون قبلاً همگام یا
                      بدون‌تصویرِ تأییدشده هستند، رد می‌شوند).
                    </span>
                    {Object.keys(syncPreviewQuery.data.byStatus).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                        {Object.entries(syncPreviewQuery.data.byStatus).map(([status, count]) => (
                          <Badge key={status} variant="secondary" appearance="outline" size="sm">
                            {SYNC_STATUS_LABELS[status] ?? status}: {count}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              disabled={syncMutation.isPending || syncPreviewQuery.isLoading}
              onClick={() => {
                if (!syncDialogSite) return
                syncMutation.mutate({ id: syncDialogSite.id, slot: Number(syncSlot) })
                setSyncDialogSite(null)
              }}
            >
              تأیید و اجرا
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
