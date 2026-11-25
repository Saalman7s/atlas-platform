'use client'

// sms/new/page.tsx — ETB-M28 کارت ۰۷
// قالب دو مرحله‌ای:
//   مرحله ۱ — انتخاب گیرنده (تمام فیلترهای DESIGN_SUMMARY §۴ + گروه‌ها + جستجو + چک‌باکس)
//   مرحله ۲ — تأیید و ارسال (تعداد گیرندگان، purpose، templateId، dryRun، تأیید صریح)
// الگوی پیشرفت از apps/etebar/app/dashboard/shares/_components/identity-batch-panel.tsx:71-98,164

import { useState, useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  RowSelectionState,
  useReactTable,
} from '@tanstack/react-table'
import {
  Button,
  Checkbox,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Label,
  Card,
  CardContent,
  CardHeader,
  CardFooter,
  CardTable,
  Container,
  Toolbar,
  ToolbarHeading,
  ToolbarTitle,
  ToolbarActions,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  ScrollArea,
  ScrollBar,
  Skeleton,
  Progress,
  KeenIcon,
  Badge,
} from '@atlas/ui'
import { toast } from 'sonner'
import { usePreviewRecipients, useCreateSmsCampaign } from '@/hooks/use-sms-campaigns'
import { smsPurposeLabels, STANDARD_SMS_PURPOSES } from '@/lib/constants/sms'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import type { RecipientFilterInput, RecipientGroup } from '@/lib/sms/recipients'

export const metadata = { title: 'کمپین جدید | اعتبار' }

// ماسک شماره موبایل — نمایش پیش‌فرض ۰۹۱۲***۴۵۶۷
function maskMobile(mobile: string): string {
  if (!mobile || mobile.length < 7) return '***'
  return mobile.slice(0, 4) + '***' + mobile.slice(-4)
}

interface PreviewRow {
  personnelId: string
  mobile: string
  fullName: string
}

type Step = 1 | 2 | 'sending'

// وضعیت پیشرفت ارسال (کپی الگو از identity-batch-panel.tsx)
interface SendProgress {
  campaignId: string
  total: number
  sent: number
  failed: number
  skipped: number
  status: string
}

const GROUP_PRESETS: { value: RecipientGroup; label: string }[] = [
  { value: 'SHAREHOLDERS', label: 'سهامداران تأییدشده' },
  { value: 'SHAREHOLDERS_PENDING', label: 'سهامداران در انتظار تأیید' },
  { value: 'PROFILE_UNCONFIRMED', label: 'پروفایل تأییدنشده' },
]

// وضعیت‌های پرسنل برای فیلتر
const PERSONNEL_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'فعال' },
  { value: 'INACTIVE', label: 'غیرفعال' },
  { value: 'SUSPENDED', label: 'تعلیق' },
]

const EMPLOYMENT_TYPE_OPTIONS = [
  { value: 'PERMANENT', label: 'رسمی' },
  { value: 'CONTRACTUAL', label: 'قراردادی' },
  { value: 'PART_TIME', label: 'پاره‌وقت' },
]

const EMPLOYMENT_STATUS_OPTIONS = [
  { value: 'EMPLOYED', label: 'شاغل' },
  { value: 'RETIRED', label: 'بازنشسته' },
]

const GENDER_OPTIONS = [
  { value: 'MALE', label: 'مرد' },
  { value: 'FEMALE', label: 'زن' },
]

export default function NewSmsCampaignPage() {
  const router = useRouter()
  const previewMutation = usePreviewRecipients()
  const createMutation = useCreateSmsCampaign()

  // --- مرحله ---
  const [step, setStep] = useState<Step>(1)

  // --- فیلترهای گیرنده ---
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [filterStatus, setFilterStatus] = useState('')
  const [filterEmploymentType, setFilterEmploymentType] = useState('')
  const [filterEmploymentStatus, setFilterEmploymentStatus] = useState('')
  const [filterGender, setFilterGender] = useState('')
  const [filterGroup, setFilterGroup] = useState<RecipientGroup | ''>('')

  // --- انتخاب ردیف (rowSelection از credits-table.tsx:147,163-190,348,363-364) ---
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })

  // --- پیش‌نمایش ---
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([])
  const [previewCount, setPreviewCount] = useState<number | null>(null)
  const [exceedsCap, setExceedsCap] = useState(false)

  // --- فرم مرحله ۲ ---
  const [title, setTitle] = useState('')
  const [purpose, setPurpose] = useState('CAMPAIGN_GENERIC')
  const [dryRun, setDryRun] = useState(false)
  const [confirmCount, setConfirmCount] = useState('')

  // --- پیشرفت ارسال ---
  const [progress, setProgress] = useState<SendProgress | null>(null)
  const runningRef = useRef(false)

  // ایجاد selection برای API
  const buildSelection = () => {
    const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id])
    const hasFilter = !!(debouncedSearch || filterStatus || filterEmploymentType || filterEmploymentStatus || filterGender || filterGroup)

    if (selectedIds.length > 0 && hasFilter) {
      return {
        mode: 'UNION' as const,
        personnelIds: selectedIds,
        filter: buildFilter(),
      }
    } else if (selectedIds.length > 0) {
      return {
        mode: 'MANUAL' as const,
        personnelIds: selectedIds,
      }
    } else {
      return {
        mode: 'FILTER' as const,
        filter: buildFilter(),
      }
    }
  }

  const buildFilter = (): RecipientFilterInput => ({
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(filterStatus ? { status: filterStatus } : {}),
    ...(filterEmploymentType ? { employmentType: filterEmploymentType } : {}),
    ...(filterEmploymentStatus ? { employmentStatus: filterEmploymentStatus } : {}),
    ...(filterGender ? { gender: filterGender } : {}),
    ...(filterGroup ? { group: filterGroup as RecipientGroup } : {}),
  })

  // پیش‌نمایش هنگام تغییر فیلتر
  useEffect(() => {
    const selection = buildSelection()
    previewMutation.mutate(selection, {
      onSuccess: (res) => {
        setPreviewRows(res?.data?.recipients ?? [])
        setPreviewCount(res?.data?.count ?? 0)
        setExceedsCap(res?.data?.exceedsCap ?? false)
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, filterStatus, filterEmploymentType, filterEmploymentStatus, filterGender, filterGroup])

  // ماسک شماره: نمایش ماسک با قابلیت reveal
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set())
  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // --- ستون‌های DataGrid ---
  const columns = useMemo<ColumnDef<PreviewRow>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          onClick={(e) => e.stopPropagation()}
          aria-label="انتخاب همه"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
          onClick={(e) => e.stopPropagation()}
          aria-label="انتخاب ردیف"
        />
      ),
      size: 40,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
    },
    {
      accessorKey: 'fullName',
      id: 'fullName',
      header: ({ column }) => <DataGridColumnHeader title="نام" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm font-medium">{row.original.fullName}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-32" />, headerTitle: 'نام' },
      size: 200,
      enableSorting: false,
    },
    {
      accessorKey: 'mobile',
      id: 'mobile',
      header: ({ column }) => <DataGridColumnHeader title="موبایل" visibility column={column} />,
      cell: ({ row }) => {
        const id = row.original.personnelId
        const revealed = revealedIds.has(id)
        return (
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm">
              {revealed ? row.original.mobile : maskMobile(row.original.mobile)}
            </span>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => toggleReveal(id)}
              aria-label={revealed ? 'پنهان کردن شماره' : 'نمایش شماره'}
            >
              <KeenIcon icon={revealed ? 'eye-slash' : 'eye'} className="text-xs" />
            </button>
          </div>
        )
      },
      meta: { skeleton: <Skeleton className="h-4 w-28" />, headerTitle: 'موبایل' },
      size: 160,
      enableSorting: false,
    },
  ], [revealedIds])

  const [columnOrder, setColumnOrder] = useState<string[]>(columns.map((c) => c.id as string))

  const table = useReactTable({
    columns,
    data: previewRows,
    pageCount: Math.ceil((previewRows.length) / pagination.pageSize),
    getRowId: (row) => row.personnelId,
    state: { pagination, rowSelection, columnOrder },
    columnResizeMode: 'onChange',
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
    enableRowSelection: true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
  })

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id])

  // Q3: بالای ۱۰۰ گیرنده = تأیید تایپ تعداد
  // {/* TODO(ETB-M28-Q3) */}
  const resolvedCount = previewCount ?? 0
  const needsDoubleConfirm = resolvedCount > 100

  function clearFilters() {
    setSearch('')
    setFilterStatus('')
    setFilterEmploymentType('')
    setFilterEmploymentStatus('')
    setFilterGender('')
    setFilterGroup('')
  }

  // --- حلقهٔ ارسال (کپی از identity-batch-panel.tsx:71-98,164) ---
  useEffect(() => {
    if (!progress || progress.status !== 'RUNNING' || runningRef.current) return
    runningRef.current = true

    let cancelled = false
    async function step() {
      while (!cancelled) {
        try {
          const res = await fetch(`/api/sms/campaigns/${progress!.campaignId}/next`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          })
          if (cancelled) return
          const json = await res.json()
          if (!res.ok) {
            if (!cancelled) toast.error(json?.error ?? 'خطا در ارسال')
            break
          }
          const c = json?.data?.campaign
          if (c) {
            setProgress({
              campaignId: c.id,
              total: c.total,
              sent: c.sent,
              failed: c.failed,
              skipped: c.skipped,
              status: c.status,
            })
          }
          if (json?.data?.done || (c && c.status !== 'RUNNING' && c.status !== 'DRAFT')) {
            break
          }
        } catch (e: unknown) {
          if (!cancelled) toast.error((e instanceof Error ? e.message : null) ?? 'خطای شبکه')
          break
        }
      }
      runningRef.current = false
    }
    step()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress?.campaignId, progress?.status])

  const isRunning = progress?.status === 'RUNNING' || progress?.status === 'DRAFT'
  const percent = progress && progress.total > 0 ? Math.round((progress.sent + progress.failed + progress.skipped) / progress.total * 100) : 0

  async function handleSubmit() {
    if (!title.trim()) { toast.error('عنوان کمپین الزامی است'); return }
    if (needsDoubleConfirm && confirmCount !== String(resolvedCount)) {
      // {/* TODO(ETB-M28-Q3) */}
      toast.error(`برای ارسال به ${resolvedCount} نفر، عدد را دقیقاً تایپ کنید`)
      return
    }
    const selection = buildSelection()
    const result = await createMutation.mutateAsync({ campaign: { title, purpose, params: {}, dryRun }, selection })
    const campaign = result?.data
    if (!campaign) return
    setProgress({ campaignId: campaign.id, total: campaign.total, sent: 0, failed: 0, skipped: 0, status: 'RUNNING' })
    setStep('sending')
  }

  // --- رندر ---

  if (step === 'sending') {
    const done = progress && (progress.status === 'DONE' || progress.status === 'CANCELLED')
    return (
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>در حال ارسال کمپین</ToolbarTitle>
            <p className="text-sm text-muted-foreground">صفحه را نبندید تا ارسال تکمیل شود</p>
          </ToolbarHeading>
        </Toolbar>
        <Card className="mt-5">
          <CardContent className="space-y-4 pt-5">
            <p className="text-sm text-muted-foreground">
              بستن این صفحه ارسال را متوقف می‌کند؛ می‌توانید از صفحه جزئیات کمپین ارسال را ادامه دهید.
            </p>
            <div className="flex items-center justify-between text-sm">
              <span>
                {progress ? `${(progress.sent + progress.failed + progress.skipped).toLocaleString('fa-IR')} از ${progress.total.toLocaleString('fa-IR')} نفر` : '—'}
              </span>
              <span className="text-muted-foreground">
                {isRunning ? 'در حال ارسال...' : done ? 'تکمیل شد' : ''}
              </span>
            </div>
            <Progress value={percent} />
            {progress && (
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-md border border-dashed border-input p-3">
                  <div className="text-muted-foreground">ارسال‌شده</div>
                  <div className="font-mono text-base text-success">{progress.sent}</div>
                </div>
                <div className="rounded-md border border-dashed border-input p-3">
                  <div className="text-muted-foreground">خطا</div>
                  <div className="font-mono text-base text-destructive">{progress.failed}</div>
                </div>
                <div className="rounded-md border border-dashed border-input p-3">
                  <div className="text-muted-foreground">رد شده</div>
                  <div className="font-mono text-base">{progress.skipped}</div>
                </div>
              </div>
            )}
            {done && progress && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => router.push(`/dashboard/sms/${progress.campaignId}`)}
              >
                مشاهده جزئیات کمپین
              </Button>
            )}
          </CardContent>
        </Card>
      </Container>
    )
  }

  if (step === 2) {
    return (
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>کمپین جدید — مرحله ۲: تأیید و ارسال</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm" onClick={() => setStep(1)}>
              <KeenIcon icon="arrow-right" className="me-1.5" />
              بازگشت به انتخاب گیرنده
            </Button>
          </ToolbarActions>
        </Toolbar>
        <Card className="mt-5">
          <CardHeader><h3 className="font-semibold">اطلاعات کمپین</h3></CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="campaign-title">عنوان کمپین <span className="text-destructive">*</span></Label>
              <Input
                id="campaign-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً: یادآوری اصلاح اطلاعات — مهرماه ۱۴۰۵"
                className="max-w-md"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="campaign-purpose">موضوع پیامک <span className="text-destructive">*</span></Label>
              <Select value={purpose} onValueChange={setPurpose}>
                <SelectTrigger className="max-w-md" id="campaign-purpose">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STANDARD_SMS_PURPOSES.map((p) => (
                    <SelectItem key={p} value={p}>{smsPurposeLabels[p] ?? p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-md border border-dashed border-input p-4 space-y-2 max-w-md">
              <div className="text-sm text-muted-foreground">تعداد گیرندگان</div>
              <div
                className="font-mono text-2xl font-bold"
                data-testid="sms-recipient-count"
              >
                {resolvedCount.toLocaleString('fa-IR')} نفر
              </div>
              {exceedsCap && (
                <p className="text-sm text-destructive">
                  تعداد از سقف مجاز (۲۰۰۰ نفر) بیشتر است — فیلترها را محدودتر کنید
                </p>
              )}
              {selectedIds.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {selectedIds.length} نفر از راه چک‌باکس اضافه/حذف شده‌اند
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="dry-run"
                checked={dryRun}
                onCheckedChange={(v) => setDryRun(!!v)}
              />
              <Label htmlFor="dry-run" className="text-sm">
                حالت آزمایشی (پیامک واقعی ارسال نمی‌شود)
              </Label>
            </div>

            {needsDoubleConfirm && (
              // {/* TODO(ETB-M28-Q3) */}
              <div className="space-y-2 max-w-md">
                <Label htmlFor="confirm-count" className="text-sm font-medium text-warning">
                  تأیید دوم — برای ارسال به بیش از ۱۰۰ نفر، عدد {resolvedCount.toLocaleString('fa-IR')} را تایپ کنید:
                </Label>
                <Input
                  id="confirm-count"
                  value={confirmCount}
                  onChange={(e) => setConfirmCount(e.target.value)}
                  placeholder={String(resolvedCount)}
                  className="max-w-xs font-mono"
                  dir="ltr"
                />
              </div>
            )}
          </CardContent>
          <CardFooter className="gap-3">
            <Button
              variant="primary"
              disabled={
                createMutation.isPending ||
                exceedsCap ||
                (needsDoubleConfirm && confirmCount !== String(resolvedCount))
              }
              onClick={handleSubmit}
              data-testid="sms-campaign-submit"
            >
              {createMutation.isPending ? 'در حال ساخت...' : 'ساخت و شروع ارسال'}
            </Button>
            <Button variant="outline" onClick={() => router.push('/dashboard/sms')}>
              انصراف
            </Button>
          </CardFooter>
        </Card>
      </Container>
    )
  }

  // step === 1
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>کمپین جدید — مرحله ۱: انتخاب گیرنده</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              گیرندگان را با فیلتر یا چک‌باکس انتخاب کنید
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/dashboard/sms')}
            >
              <KeenIcon icon="arrow-right" className="me-1.5" />
              انصراف
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        {/* فیلترها */}
        <Card className="mb-5">
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <KeenIcon icon="magnifier" className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pe-9"
                  placeholder="نام، کد پرسنلی، کد ملی یا موبایل..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <Select value={filterGroup} onValueChange={(v) => setFilterGroup(v === 'none' ? '' : v as RecipientGroup)}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="گروه پیش‌تعریف‌شده" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">همه گروه‌ها</SelectItem>
                  {GROUP_PRESETS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === 'none' ? '' : v)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="وضعیت پرسنل" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">همه وضعیت‌ها</SelectItem>
                  {PERSONNEL_STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterEmploymentType} onValueChange={(v) => setFilterEmploymentType(v === 'none' ? '' : v)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="نوع استخدام" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">همه انواع</SelectItem>
                  {EMPLOYMENT_TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterEmploymentStatus} onValueChange={(v) => setFilterEmploymentStatus(v === 'none' ? '' : v)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="شاغل / بازنشسته" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">همه</SelectItem>
                  {EMPLOYMENT_STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterGender} onValueChange={(v) => setFilterGender(v === 'none' ? '' : v)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="جنسیت" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">همه</SelectItem>
                  {GENDER_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {(search || filterStatus || filterEmploymentType || filterEmploymentStatus || filterGender || filterGroup) && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  <KeenIcon icon="cross" className="me-1" />
                  پاک کردن
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* شمارنده زنده + جدول */}
        <DataGrid
          table={table}
          recordCount={previewRows.length}
          isLoading={previewMutation.isPending}
          tableLayout={{ columnsResizable: true, columnsPinnable: false, columnsMovable: false, columnsVisibility: false }}
          tableClassNames={{ edgeCell: 'px-5' }}
        >
          <Card>
            <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-4 gap-3">
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">تعداد گیرندگان:</span>
                <span
                  className="font-mono font-bold text-base"
                  data-testid="sms-recipient-count"
                >
                  {previewCount !== null ? previewCount.toLocaleString('fa-IR') : '—'} نفر
                </span>
                {previewMutation.isPending && (
                  <span className="text-xs text-muted-foreground">در حال محاسبه...</span>
                )}
                {exceedsCap && (
                  <Badge variant="destructive" className="text-xs">
                    از سقف ۲۰۰۰ بیشتر است
                  </Badge>
                )}
              </div>
              {selectedIds.length > 0 && (
                <span className="text-sm text-muted-foreground">
                  {selectedIds.length} نفر به‌صورت دستی انتخاب/حذف شده
                </span>
              )}
            </CardHeader>
            <CardTable>
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>
            <CardFooter>
              <DataGridPagination />
            </CardFooter>
          </Card>
        </DataGrid>

        <div className="mt-5 flex justify-end">
          <Button
            variant="primary"
            disabled={exceedsCap || (previewCount === 0)}
            onClick={() => setStep(2)}
          >
            ادامه: تأیید و ارسال
            <KeenIcon icon="arrow-left" className="ms-2" />
          </Button>
        </div>
      </Container>
    </>
  )
}
