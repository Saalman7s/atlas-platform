// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/users-list.tsx

'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { Card, CardHeader, CardTable, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState } from '@/components/common/empty-state'
import { Search, X, FileUp, CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react'
import { toJalaliDateTime } from '@atlas/persian-date'

const TYPE_LABELS: Record<string, string> = {
  PERSONNEL: 'پرسنل',
  CREDIT: 'اعتبارات',
  SUPPLIER: 'فروشگاه‌ها',
  EXPENSE: 'هزینه‌ها',
  STORE: 'فروشگاه',
}

const STATUS_CONFIG: Record<string, { label: string; variant: 'success' | 'warning' | 'destructive' | 'secondary'; icon: any }> = {
  COMPLETED: { label: 'موفق', variant: 'success', icon: CheckCircle2 },
  FAILED: { label: 'ناموفق', variant: 'destructive', icon: XCircle },
  PROCESSING: { label: 'در حال پردازش', variant: 'warning', icon: Loader2 },
  PENDING: { label: 'در انتظار', variant: 'secondary', icon: Clock },
}

export function ImportLogsList() {
  const router = useRouter()
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)

  const [prevDebouncedSearch, setPrevDebouncedSearch] = useState(debouncedSearch)
  if (debouncedSearch !== prevDebouncedSearch) {
    setPrevDebouncedSearch(debouncedSearch)
    setPage(1)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['import-logs', page, debouncedSearch, type, status],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(type !== 'all' ? { type } : {}),
        ...(status !== 'all' ? { status } : {}),
      })
      const res = await fetch(`/api/import-logs?${params}`)
      return res.json()
    },
  })

  const logs = data?.data?.items || []
  const total = data?.data?.pagination?.total || 0
  const totalPages = data?.data?.pagination?.totalPages || 1

  return (
    <Card>
      <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center gap-3 py-5">
        <div className="flex flex-col sm:flex-row gap-2 grow">
          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="جستجو نام فایل..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
              }}
              className="ps-9 w-full sm:w-56"
            />
            {search && (
              <Button
                mode="icon"
                variant="dim"
                className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
                onClick={() => setSearch('')}
              >
                <X />
              </Button>
            )}
          </div>
          <Select
            value={type}
            onValueChange={(v) => {
              setType(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="نوع ورودی" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه انواع</SelectItem>
              <SelectItem value="PERSONNEL">پرسنل</SelectItem>
              <SelectItem value="CREDIT">اعتبارات</SelectItem>
              <SelectItem value="SUPPLIER">فروشگاه‌ها</SelectItem>
              <SelectItem value="EXPENSE">هزینه‌ها</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="وضعیت" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه وضعیت‌ها</SelectItem>
              <SelectItem value="COMPLETED">موفق</SelectItem>
              <SelectItem value="FAILED">ناموفق</SelectItem>
              <SelectItem value="PROCESSING">در حال پردازش</SelectItem>
              <SelectItem value="PENDING">در انتظار</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardTable>
        <div className="divide-y divide-border">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3 animate-pulse">
                  <div className="size-10 rounded-lg bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-48" />
                    <div className="h-3 bg-muted rounded w-32" />
                  </div>
                  <div className="h-6 w-20 bg-muted rounded" />
                </div>
              ))
            : logs.map((log: any) => {
                const statusConfig = STATUS_CONFIG[log.status] || STATUS_CONFIG.PENDING
                const StatusIcon = statusConfig.icon
                return (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 px-5 py-3 hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => router.push(`/dashboard/import-logs/${log.id}`)}
                  >
                    <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <FileUp className="size-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium truncate">{log.fileName}</span>
                        <Badge variant="outline" className="text-xs shrink-0">
                          {TYPE_LABELS[log.type] || log.type}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground space-y-0.5">
                        <div>
                          {log.uploadedBy.name} · {toJalaliDateTime(log.uploadedAt)}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-success">✓ {log.successCount} موفق</span>
                          {log.failureCount > 0 && (
                            <span className="text-destructive">✗ {log.failureCount} خطا</span>
                          )}
                          <span className="text-muted-foreground">از {log.totalRows} ردیف</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={statusConfig.variant} className="text-xs">
                        <StatusIcon className="size-3 me-1" />
                        {statusConfig.label}
                      </Badge>
                    </div>
                  </div>
                )
              })}
          {!isLoading && logs.length === 0 && (
            <div className="p-8">
              <EmptyState
                title="هنوز ورودی دسته‌ای ثبت نشده"
                description="ورودی‌های دسته‌ای شما در اینجا نمایش داده می‌شود"
                illustration="10"
              />
            </div>
          )}
        </div>
      </CardTable>

      {totalPages > 1 && (
        <CardFooter className="flex items-center justify-between py-4 px-5">
          <span className="text-sm text-muted-foreground">مجموع: {total} ورودی</span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              قبلی
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              بعدی
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  )
}
