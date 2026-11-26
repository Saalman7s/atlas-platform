'use client'

// sms/[id]/page.tsx — ETB-M28 کارت ۰۷
// جزئیات کمپین + جدول گیرندگان + دکمه «ادامه» برای کمپین RUNNING/DRAFT
// الگو از apps/etebar/app/dashboard/promotions/_components/promotion-detail.tsx
// الگوی پیشرفت از apps/etebar/app/dashboard/shares/_components/identity-batch-panel.tsx:71-98,164

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  Button,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import { useMemo } from 'react'
import { toast } from 'sonner'
import Link from 'next/link'
import { useSmsCampaign } from '@/hooks/use-sms-campaigns'
import { CampaignStatusBadge } from '../_components/campaign-status-badge'
import { toJalaliDateTime } from '@atlas/persian-date'

// ماسک موبایل — هرگز در title/data-* رندر نمی‌شود
function maskMobile(mobile: string): string {
  if (!mobile || mobile.length < 7) return '***'
  return mobile.slice(0, 4) + '***' + mobile.slice(-4)
}

const RECIPIENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'در انتظار',
  SENT: 'ارسال‌شده',
  FAILED: 'خطا',
  SKIPPED: 'رد شده',
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 py-3 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground sm:w-44 shrink-0">{label}</span>
      <span className="text-sm font-medium">{value ?? '—'}</span>
    </div>
  )
}

interface RecipientRow {
  id: string
  personnelId: string | null
  fullName: string | null
  mobile: string
  status: string
  error: string | null
  sentAt: Date | string | null
}

export default function SmsCampaignDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const { data, isLoading, refetch } = useSmsCampaign(id)
  const campaign = data?.data?.campaign
  const recipientsData = data?.data?.recipients

  // pagination گیرندگان از query string مستقل — DataGrid local
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [filterStatus, setFilterStatus] = useState('')
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set())

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // --- حلقهٔ «ادامه» (کپی از identity-batch-panel.tsx:71-98,164) ---
  const [isResuming, setIsResuming] = useState(false)
  const [progressSent, setProgressSent] = useState(0)
  const runningRef = useRef(false)

  async function resumeCampaign() {
    if (runningRef.current) return
    setIsResuming(true)
    setProgressSent(campaign?.sent ?? 0)
    runningRef.current = true

    let cancelled = false
    while (!cancelled) {
      try {
        const res = await fetch(`/api/sms/campaigns/${id}/next`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        })
        if (cancelled) break
        const json = await res.json()
        if (!res.ok) {
          if (!cancelled) toast.error(json?.error ?? 'خطا در ادامه ارسال')
          break
        }
        const c = json?.data?.campaign
        if (c) setProgressSent(c.sent + c.failed + c.skipped)
        if (json?.data?.done || (c && c.status !== 'RUNNING' && c.status !== 'DRAFT')) {
          await refetch()
          toast.success('ارسال کمپین تکمیل شد')
          break
        }
      } catch (e: unknown) {
        if (!cancelled) toast.error((e instanceof Error ? e.message : null) ?? 'خطای شبکه')
        break
      }
    }

    runningRef.current = false
    setIsResuming(false)
  }

  const percent = campaign ? Math.round((progressSent) / Math.max(1, campaign.total) * 100) : 0

  // --- ستون‌های DataGrid گیرندگان ---
  const recipients: RecipientRow[] = useMemo(() => {
    const items: RecipientRow[] = recipientsData?.items ?? []
    if (!filterStatus) return items
    return items.filter((r) => r.status === filterStatus)
  }, [recipientsData, filterStatus])

  const columns = useMemo<ColumnDef<RecipientRow>[]>(() => [
    {
      accessorKey: 'fullName',
      id: 'fullName',
      header: ({ column }) => <DataGridColumnHeader title="نام" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm">{row.original.fullName ?? '—'}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-32" />, headerTitle: 'نام' },
      size: 200,
      enableSorting: false,
    },
    {
      accessorKey: 'mobile',
      id: 'mobile',
      header: ({ column }) => <DataGridColumnHeader title="موبایل" visibility column={column} />,
      cell: ({ row }) => {
        const rid = row.original.id
        const revealed = revealedIds.has(rid)
        // هرگز mobile در title/data-* رندر نمی‌شود
        return (
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm">
              {revealed ? row.original.mobile : maskMobile(row.original.mobile)}
            </span>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => toggleReveal(rid)}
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
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm">{RECIPIENT_STATUS_LABELS[row.original.status] ?? row.original.status}</span>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-20" />, headerTitle: 'وضعیت' },
      size: 120,
      enableSorting: false,
    },
    {
      accessorKey: 'error',
      id: 'error',
      header: ({ column }) => <DataGridColumnHeader title="پیام خطا" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-xs text-destructive">{row.original.error ?? '—'}</span>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-40" />, headerTitle: 'پیام خطا' },
      size: 220,
      enableSorting: false,
    },
    {
      accessorKey: 'sentAt',
      id: 'sentAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان ارسال" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.sentAt ? toJalaliDateTime(new Date(row.original.sentAt)) : '—'}
        </span>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-28" />, headerTitle: 'زمان ارسال' },
      size: 160,
      enableSorting: false,
    },
  ], [revealedIds])

  const [columnOrder, setColumnOrder] = useState<string[]>(columns.map((c) => c.id as string))

  const table = useReactTable({
    columns,
    data: recipients,
    pageCount: Math.ceil(recipients.length / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination, columnOrder },
    columnResizeMode: 'onChange',
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
  })

  if (isLoading) {
    return (
      <>
        <Container><Skeleton className="h-16 w-full" /></Container>
        <Container><Skeleton className="h-64 w-full rounded-xl" /></Container>
      </>
    )
  }

  if (!campaign) {
    return (
      <Container>
        <div className="card p-12 text-center text-muted-foreground">
          <KeenIcon icon="abstract-14" className="text-4xl mb-3 mx-auto block" />
          <p>کمپین یافت نشد</p>
        </div>
      </Container>
    )
  }

  const canResume = (campaign.status === 'RUNNING' || campaign.status === 'DRAFT') && !isResuming

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{campaign.title}</ToolbarTitle>
            <div className="flex items-center gap-3 mt-1">
              <CampaignStatusBadge status={campaign.status} />
              {campaign.dryRun && <span className="text-xs text-muted-foreground">(آزمایشی)</span>}
            </div>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/sms">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت
              </Button>
            </Link>
            {canResume && (
              <Button variant="primary" size="sm" onClick={resumeCampaign}>
                <KeenIcon icon="send" className="me-1.5" />
                ادامه ارسال
              </Button>
            )}
            {isResuming && (
              <Button variant="primary" size="sm" disabled>
                در حال ارسال...
              </Button>
            )}
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-5" data-testid="sms-campaign-detail">
          {/* اطلاعات کمپین */}
          <div className="grid lg:grid-cols-3 gap-5">
            <Card className="lg:col-span-2">
              <CardHeader><h3 className="font-semibold">اطلاعات کمپین</h3></CardHeader>
              <CardContent>
                <Row label="عنوان" value={campaign.title} />
                <Row label="موضوع" value={campaign.purpose} />
                <Row label="شناسه قالب" value={campaign.templateId ? String(campaign.templateId) : '—'} />
                <Row label="وضعیت" value={<CampaignStatusBadge status={campaign.status} />} />
                <Row label="حالت آزمایشی" value={campaign.dryRun ? 'بله' : 'خیر'} />
                <Row label="تاریخ ایجاد" value={toJalaliDateTime(new Date(campaign.createdAt))} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><h3 className="font-semibold">آمار ارسال</h3></CardHeader>
              <CardContent>
                <Row label="کل گیرندگان" value={campaign.total.toLocaleString('fa-IR') + ' نفر'} />
                <Row label="ارسال‌شده" value={campaign.sent.toLocaleString('fa-IR')} />
                <Row label="خطا" value={campaign.failed.toLocaleString('fa-IR')} />
                <Row label="رد شده" value={campaign.skipped.toLocaleString('fa-IR')} />
              </CardContent>
            </Card>
          </div>

          {/* نوار پیشرفت در حین ادامه */}
          {isResuming && (
            <Card>
              <CardContent className="py-4 space-y-3">
                <p className="text-sm text-muted-foreground">
                  بستن این صفحه ارسال را متوقف می‌کند؛ می‌توانید دوباره از این صفحه ادامه دهید.
                </p>
                <div className="flex items-center justify-between text-sm">
                  <span>{progressSent.toLocaleString('fa-IR')} از {campaign.total.toLocaleString('fa-IR')} نفر</span>
                  <span className="text-muted-foreground">در حال ارسال...</span>
                </div>
                <Progress value={percent} />
              </CardContent>
            </Card>
          )}

          {/* جدول گیرندگان */}
          <DataGrid
            table={table}
            recordCount={recipients.length}
            isLoading={isLoading}
            tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: false, columnsVisibility: true }}
            tableClassNames={{ edgeCell: 'px-5' }}
          >
            <Card>
              <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-4 gap-3">
                <h4 className="font-medium text-sm">فهرست گیرندگان</h4>
                <div className="ms-auto">
                  <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === 'none' ? '' : v)}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="همه وضعیت‌ها" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">همه وضعیت‌ها</SelectItem>
                      {Object.entries(RECIPIENT_STATUS_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardTable>
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>
              <CardFooter><DataGridPagination /></CardFooter>
            </Card>
          </DataGrid>
        </div>
      </Container>
    </>
  )
}
