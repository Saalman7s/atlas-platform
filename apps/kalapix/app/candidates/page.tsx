'use client'

import { Suspense, useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Filter } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardHeading,
  CardToolbar,
  CardContent,
  Tabs,
  TabsList,
  TabsTrigger,
  Badge,
  Input,
  Button,
  Skeleton,
  EmptyState,
  KeenIcon,
  Popover,
  PopoverTrigger,
  PopoverContent,
  Checkbox,
  Switch,
  Label,
} from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { useUndoToast } from '@/hooks/use-undo-toast'
import { ImageZoomDialog } from '@/components/image-zoom-dialog'
import type {
  KalapixCandidateFacets,
  KalapixCandidateGroup,
  KalapixCandidateItem,
  KalapixRepairWecoboxResult,
  PaginatedResult,
} from '@/lib/types'

const PAGE_SIZE = 24
const MAX_SELECTED = 2

/** `?sourceType=snapp,iranian` → `['snapp', 'iranian']` — همان قرارداد بک‌اند
 * (`toStringArray` در candidates-query.dto.ts). */
function parseListParam(value: string | null): string[] {
  return value ? value.split(',').filter(Boolean) : []
}

function parseBoolParam(value: string | null): boolean {
  return value === '1'
}

/** بخش مشترک query string سه فیلتر جدید — هم برای فهرست، هم برای facets. */
function buildFilterQueryPart(sourceTypes: string[], noVerifiedImage: boolean, liveOnWc: boolean): string {
  const params = new URLSearchParams()
  if (sourceTypes.length > 0) params.set('sourceType', sourceTypes.join(','))
  if (noVerifiedImage) params.set('noVerifiedImage', 'true')
  if (liveOnWc) params.set('liveOnWc', 'true')
  return params.toString()
}

/** Port of `ui.py`'s `_srcBadge` — classifies a candidate's `sourceType`
 * into the same three operator-facing buckets Python showed as emoji
 * badges. Non-selectable rows (`selectable=false`) are the "foreign
 * sample" preview thumbnails — never a real pick, shown for context only. */
function classifySource(item: KalapixCandidateItem): { label: string; emoji: string } {
  if (!item.selectable) return { label: 'نمونه خارجی', emoji: '🌍' }
  if (item.sourceType === 'snapp') return { label: 'اسنپ', emoji: '🛒' }
  if (item.sourceType === 'google') return { label: 'گوگل', emoji: '🔍' }
  return { label: 'ایرانی', emoji: '🇮🇷' }
}

function googleSearchUrl(barcode: string, productName: string | null): string {
  const q = productName ? `${barcode} ${productName}` : barcode
  return `https://www.google.com/search?udm=2&q=${encodeURIComponent(q)}`
}

function CandidateThumb({
  item,
  selected,
  onToggle,
  onZoom,
}: {
  item: KalapixCandidateItem
  selected: boolean
  onToggle?: () => void
  onZoom: () => void
}) {
  const { emoji } = classifySource(item)
  return (
    <div
      className={[
        'group relative aspect-square rounded-md overflow-hidden bg-muted border-2 transition-colors',
        onToggle ? 'cursor-pointer' : '',
        selected ? 'border-primary' : 'border-transparent',
      ].join(' ')}
      onClick={onToggle}
    >
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.imageUrl} alt="" className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center">
          <KeenIcon icon="picture" className="text-2xl text-muted-foreground" />
        </div>
      )}
      <span className="absolute top-1 right-1 text-sm leading-none drop-shadow" title={classifySource(item).label}>
        {emoji}
      </span>
      {selected && (
        <span className="absolute inset-0 flex items-center justify-center bg-primary/20">
          <KeenIcon icon="verify" className="text-2xl text-primary drop-shadow" />
        </span>
      )}
      <button
        type="button"
        className="absolute bottom-1 left-1 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100"
        onClick={(e) => {
          e.stopPropagation()
          onZoom()
        }}
      >
        بزرگ‌نمایی
      </button>
    </div>
  )
}

function CandidateBlock({
  group,
  mode,
  selected,
  onToggleSelect,
  onApprove,
  onReject,
  onRevoke,
  onZoom,
  isPending,
}: {
  group: KalapixCandidateGroup
  mode: 'pending' | 'approved'
  selected: Set<number>
  onToggleSelect: (barcode: string, item: KalapixCandidateItem) => void
  onApprove: (barcode: string) => void
  onReject: (barcode: string) => void
  onRevoke: (candidateId: number) => void
  onZoom: (url: string) => void
  isPending: boolean
}) {
  const counts = group.candidates.reduce(
    (acc, c) => {
      const { label } = classifySource(c)
      acc[label] = (acc[label] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  return (
    <Card className="overflow-hidden">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5 min-w-0">
            <a
              href={googleSearchUrl(group.barcode, group.productName)}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-sm text-primary hover:underline truncate"
            >
              {group.barcode}
            </a>
            <span className="text-xs text-muted-foreground truncate">{group.productName ?? '—'}</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {Object.entries(counts).map(([label, count]) => (
              <Badge key={label} variant="secondary" className="text-[10px]">
                {label}: {count}
              </Badge>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {group.candidates.map((item) =>
            mode === 'pending' ? (
              <CandidateThumb
                key={item.id}
                item={item}
                selected={selected.has(item.id)}
                onToggle={item.selectable ? () => onToggleSelect(group.barcode, item) : undefined}
                onZoom={() => item.imageUrl && onZoom(item.imageUrl)}
              />
            ) : (
              <div key={item.id} className="flex flex-col gap-1">
                <CandidateThumb item={item} selected={false} onZoom={() => item.imageUrl && onZoom(item.imageUrl)} />
                <Button size="sm" variant="outline" disabled={isPending} onClick={() => onRevoke(item.id)}>
                  لغو تأیید
                </Button>
              </div>
            ),
          )}
        </div>

        {mode === 'pending' && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="flex-1"
              disabled={isPending || selected.size === 0}
              onClick={() => onApprove(group.barcode)}
            >
              تأیید ({selected.size}/{MAX_SELECTED})
            </Button>
            <Button size="sm" variant="outline" className="flex-1" disabled={isPending} onClick={() => onReject(group.barcode)}>
              رد همه
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** فیلتر سه‌گانهٔ شکاف پوشش تصویر — docs/kalapix/IMAGE_COVERAGE_STRATEGY.md.
 * فهرست `sourceType` کاملاً داده‌محور است (از facets بک‌اند می‌آید، نه enum
 * ثابت این فایل) تا منابع تازه (`shopify`، دامنه‌های کشف‌شده) خودکار ظاهر شوند. */
function CandidateFiltersPopover({
  facets,
  sourceTypes,
  onToggleSourceType,
  noVerifiedImage,
  onNoVerifiedImageChange,
  liveOnWc,
  onLiveOnWcChange,
}: {
  facets: KalapixCandidateFacets | undefined
  sourceTypes: string[]
  onToggleSourceType: (value: string) => void
  noVerifiedImage: boolean
  onNoVerifiedImageChange: (checked: boolean) => void
  liveOnWc: boolean
  onLiveOnWcChange: (checked: boolean) => void
}) {
  const activeCount = sourceTypes.length + (noVerifiedImage ? 1 : 0) + (liveOnWc ? 1 : 0)

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Filter className="size-4 me-1.5" />
          فیلترها
          {activeCount > 0 && (
            <Badge size="sm" variant="outline" className="ms-1.5">
              {activeCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2.5">
              <Switch id="filter-no-image" checked={noVerifiedImage} onCheckedChange={onNoVerifiedImageChange} size="sm" />
              <Label htmlFor="filter-no-image" className="grow flex items-center justify-between font-normal gap-1.5">
                فقط بدون تصویر تأییدشده
                <span className="text-xs text-muted-foreground">{facets?.noVerifiedImageCount ?? '—'}</span>
              </Label>
            </div>
            <div className="flex items-center gap-2.5">
              <Switch id="filter-live-wc" checked={liveOnWc} onCheckedChange={onLiveOnWcChange} size="sm" />
              <Label htmlFor="filter-live-wc" className="grow flex items-center justify-between font-normal gap-1.5">
                فقط زنده روی ووکامرس
                <span className="text-xs text-muted-foreground">{facets?.liveOnWcCount ?? '—'}</span>
              </Label>
            </div>
          </div>

          {facets && facets.sourceTypes.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <div className="text-xs font-medium text-muted-foreground">منبع کاندیدا</div>
              <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto">
                {facets.sourceTypes.map(({ value, count }) => (
                  <div key={value} className="flex items-center gap-2.5">
                    <Checkbox
                      id={`source-${value}`}
                      checked={sourceTypes.includes(value)}
                      onCheckedChange={() => onToggleSourceType(value)}
                    />
                    <Label
                      htmlFor={`source-${value}`}
                      className="grow flex items-center justify-between font-normal gap-1.5 font-mono text-xs"
                    >
                      {value}
                      <span className="text-muted-foreground">{count}</span>
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function CandidatesPageInner() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [tab, setTab] = useState<'pending' | 'approved'>(() =>
    searchParams.get('tab') === 'approved' ? 'approved' : 'pending',
  )
  const [page, setPage] = useState(() => {
    const fromUrl = Number(searchParams.get('page'))
    return Number.isInteger(fromUrl) && fromUrl > 0 ? fromUrl : 1
  })
  const [sourceTypes, setSourceTypes] = useState<string[]>(() => parseListParam(searchParams.get('sourceType')))
  const [noVerifiedImage, setNoVerifiedImage] = useState(() => parseBoolParam(searchParams.get('noVerifiedImage')))
  const [liveOnWc, setLiveOnWc] = useState(() => parseBoolParam(searchParams.get('liveOnWc')))
  const [zoomUrl, setZoomUrl] = useState<string | null>(null)
  const [selections, setSelections] = useState<Record<string, Set<number>>>({})
  const { search, debouncedSearch, setSearch, resetSearch } = useDebouncedSearch(searchParams.get('search') ?? '')
  const queryClient = useQueryClient()
  const { notifyWithUndo } = useUndoToast()

  // فیلترها در URL منعکس می‌شوند تا اپراتور بتواند وضعیت بررسی را با لینک
  // نگه دارد/به‌اشتراک بگذارد — بدون هیچ فیلتری، URL تمیز می‌ماند (بدون رگرسیون).
  useEffect(() => {
    const params = new URLSearchParams()
    if (tab !== 'pending') params.set('tab', tab)
    if (page !== 1) params.set('page', String(page))
    if (debouncedSearch) params.set('search', debouncedSearch)
    if (sourceTypes.length > 0) params.set('sourceType', sourceTypes.join(','))
    if (noVerifiedImage) params.set('noVerifiedImage', '1')
    if (liveOnWc) params.set('liveOnWc', '1')
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page, debouncedSearch, sourceTypes, noVerifiedImage, liveOnWc, pathname])

  const filterQueryPart = buildFilterQueryPart(sourceTypes, noVerifiedImage, liveOnWc)

  const pendingQuery = useQuery({
    queryKey: ['kalapix', 'candidates', 'pending', page, debouncedSearch, sourceTypes, noVerifiedImage, liveOnWc],
    queryFn: () =>
      kalapixRequest<PaginatedResult<KalapixCandidateGroup>>(
        `candidates?page=${page}&limit=${PAGE_SIZE}${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''}${filterQueryPart ? `&${filterQueryPart}` : ''}`,
      ),
    enabled: tab === 'pending',
    placeholderData: keepPreviousData,
  })

  const approvedQuery = useQuery({
    queryKey: ['kalapix', 'candidates', 'approved', page, sourceTypes, noVerifiedImage, liveOnWc],
    queryFn: () =>
      kalapixRequest<PaginatedResult<KalapixCandidateGroup>>(
        `candidates/approved?page=${page}&limit=${PAGE_SIZE}${filterQueryPart ? `&${filterQueryPart}` : ''}`,
      ),
    enabled: tab === 'approved',
    placeholderData: keepPreviousData,
  })

  // مستقل از فهرست/صفحه‌بندی — تا ورق‌زدن صفحه شمارندهٔ کنار فیلترها را دوباره حساب نکند.
  const facetsQuery = useQuery({
    queryKey: ['kalapix', 'candidates', 'facets', tab, tab === 'pending' ? debouncedSearch : '', sourceTypes, noVerifiedImage, liveOnWc],
    queryFn: () => {
      const params = new URLSearchParams()
      if (tab === 'pending' && debouncedSearch) params.set('search', debouncedSearch)
      if (sourceTypes.length > 0) params.set('sourceType', sourceTypes.join(','))
      if (noVerifiedImage) params.set('noVerifiedImage', 'true')
      if (liveOnWc) params.set('liveOnWc', 'true')
      const qs = params.toString()
      return kalapixRequest<KalapixCandidateFacets>(
        `candidates/${tab === 'approved' ? 'approved/' : ''}facets${qs ? `?${qs}` : ''}`,
      )
    },
    placeholderData: keepPreviousData,
  })

  const toggleSourceType = (value: string) => {
    setSourceTypes((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]))
    setPage(1)
  }

  const handleNoVerifiedImageChange = (checked: boolean) => {
    setNoVerifiedImage(checked)
    setPage(1)
  }

  const handleLiveOnWcChange = (checked: boolean) => {
    setLiveOnWc(checked)
    setPage(1)
  }

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['kalapix', 'candidates'] })
  }

  const toggleSelect = (barcode: string, item: KalapixCandidateItem) => {
    setSelections((prev) => {
      const current = new Set(prev[barcode] ?? [])
      if (current.has(item.id)) {
        current.delete(item.id)
      } else {
        if (current.size >= MAX_SELECTED) {
          toast.error(`حداکثر ${MAX_SELECTED} تصویر قابل انتخاب است`)
          return prev
        }
        current.add(item.id)
      }
      return { ...prev, [barcode]: current }
    })
  }

  const approveMutation = useMutation({
    mutationFn: (barcode: string) =>
      kalapixRequest<{ ok: boolean; error?: string }>('candidates/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode, candidateIds: [...(selections[barcode] ?? [])] }),
      }),
    onSuccess: (result, barcode) => {
      if (result.ok) {
        toast.success('تصویر تأیید شد')
        setSelections((prev) => {
          const next = { ...prev }
          delete next[barcode]
          return next
        })
        invalidateAll()
      } else {
        toast.error(result.error ?? 'تأیید ناموفق بود')
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const rejectMutation = useMutation({
    mutationFn: (barcode: string) =>
      kalapixRequest<{ ok: boolean }>('candidates/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode }),
      }),
    onSuccess: () => {
      toast.success('کاندیداهای این بارکد رد شدند')
      invalidateAll()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const revokeMutation = useMutation({
    mutationFn: (candidateId: number) =>
      kalapixRequest<{ ok: boolean }>('candidates/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId }),
      }),
    onSuccess: () => {
      toast.success('تأیید تصویر لغو شد')
      invalidateAll()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const repairWecoboxMutation = useMutation({
    mutationFn: () => kalapixRequest<KalapixRepairWecoboxResult>('candidates/repair-wecobox', { method: 'POST' }),
    onSuccess: (result) => {
      const message =
        result.fixed > 0
          ? `${result.fixed} تصویر روی ${result.barcodes.length} بارکد تعمیر شد`
          : 'مورد ناهماهنگی برای تعمیر یافت نشد'
      notifyWithUndo(message, result.undoLogId, invalidateAll)
      invalidateAll()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const activeQuery = tab === 'pending' ? pendingQuery : approvedQuery
  const groups = activeQuery.data?.items ?? []
  const total = activeQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const isMutating = approveMutation.isPending || rejectMutation.isPending || revokeMutation.isPending

  return (
    <div className="container-fixed flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardHeading>کاندیداهای تصویر</CardHeading>
          <CardToolbar className="gap-2.5 items-center">
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setTab(value as typeof tab)
                setPage(1)
              }}
            >
              <TabsList>
                <TabsTrigger value="pending">در انتظار</TabsTrigger>
                <TabsTrigger value="approved">تاریخچه تأییدشده</TabsTrigger>
              </TabsList>
            </Tabs>
            {tab === 'pending' && (
              <div className="relative">
                <Input
                  placeholder="جستجو بر اساس بارکد..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  className="w-56"
                />
                {search.length > 0 && (
                  <Button
                    mode="icon"
                    variant="ghost"
                    className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
                    onClick={() => {
                      resetSearch()
                      setPage(1)
                    }}
                  >
                    <KeenIcon icon="cross" className="text-xs" />
                  </Button>
                )}
              </div>
            )}
            <CandidateFiltersPopover
              facets={facetsQuery.data}
              sourceTypes={sourceTypes}
              onToggleSourceType={toggleSourceType}
              noVerifiedImage={noVerifiedImage}
              onNoVerifiedImageChange={handleNoVerifiedImageChange}
              liveOnWc={liveOnWc}
              onLiveOnWcChange={handleLiveOnWcChange}
            />
            {tab === 'approved' && (
              <Button
                size="sm"
                variant="outline"
                disabled={repairWecoboxMutation.isPending}
                onClick={() => repairWecoboxMutation.mutate()}
              >
                <KeenIcon icon="setting-4" className="me-1.5" />
                {repairWecoboxMutation.isPending ? 'در حال تعمیر…' : 'تعمیر ناهماهنگی‌های wecobox'}
              </Button>
            )}
          </CardToolbar>
        </CardHeader>
        <CardContent>
          {!activeQuery.isLoading && !activeQuery.isError && (
            <div className="text-sm text-muted-foreground mb-3">{total.toLocaleString('fa-IR')} بارکد منطبق</div>
          )}
          {activeQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-56 w-full rounded-lg" />
              ))}
            </div>
          ) : activeQuery.isError ? (
            <EmptyState title="دریافت کاندیداها ناموفق بود" description="لطفاً بعداً دوباره تلاش کنید." />
          ) : groups.length === 0 ? (
            <EmptyState title="کاندیدایی یافت نشد" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {groups.map((group) => (
                <CandidateBlock
                  key={group.barcode}
                  group={group}
                  mode={tab}
                  selected={selections[group.barcode] ?? new Set()}
                  onToggleSelect={toggleSelect}
                  onApprove={(barcode) => approveMutation.mutate(barcode)}
                  onReject={(barcode) => rejectMutation.mutate(barcode)}
                  onRevoke={(candidateId) => revokeMutation.mutate(candidateId)}
                  onZoom={setZoomUrl}
                  isPending={isMutating}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-5">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                قبلی
              </Button>
              <span className="text-sm text-muted-foreground">
                صفحه {page} از {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                بعدی
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <ImageZoomDialog src={zoomUrl} onOpenChange={(open) => !open && setZoomUrl(null)} />
    </div>
  )
}

// useSearchParams() در یک کامپوننت کلاینتی، هنگام prerender استاتیک باید داخل یک
// مرز Suspense باشد؛ وگرنه build با خطای missing-suspense-with-csr-bailout می‌شکند.
// این خطا با Next 16 اجباری شد. پیش‌تر پنهان بود چون build از کش قدیمی Nexus
// نسخه‌ی قدیمی‌تر Next را می‌گرفت — با رجیستری عمومی npm آشکار شد.
export default function CandidatesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 p-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <CandidatesPageInner />
    </Suspense>
  )
}
