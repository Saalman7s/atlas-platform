'use client'

import { EmptyState } from '@/components/common/empty-state'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, X, Activity } from 'lucide-react'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { Card, CardHeader, CardTable, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const ACTION_LABELS: Record<string, { label: string; variant: 'primary' | 'secondary' | 'destructive' | 'outline' }> = {
  CREATE: { label: 'ایجاد', variant: 'primary' },
  UPDATE: { label: 'ویرایش', variant: 'secondary' },
  DELETE: { label: 'حذف', variant: 'destructive' },
  LOGIN:  { label: 'ورود',  variant: 'outline' },
}

export function LogsList() {
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [entity, setEntity] = useState('all')
  const [page, setPage] = useState(1)

  const [prevDebouncedSearch, setPrevDebouncedSearch] = useState(debouncedSearch)
  if (debouncedSearch !== prevDebouncedSearch) {
    setPrevDebouncedSearch(debouncedSearch)
    setPage(1)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['logs', page, debouncedSearch, entity],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), limit: '20', ...(debouncedSearch ? { query: debouncedSearch } : {}), ...(entity !== 'all' ? { entity } : {}) })
      return fetch(`/api/logs?${p}`).then(r => r.json())
    },
  })

  const logs = data?.data || []
  const total = data?.pagination?.total || 0
  const totalPages = Math.ceil(total / 20)

  return (
    <Card>
      <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center gap-3 py-5">
        <div className="flex flex-col sm:flex-row gap-2 grow">
          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
            <Input placeholder="جستجو..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9 w-full sm:w-56" />
            {search && <Button mode="icon" variant="dim" className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6" onClick={() => setSearch('')}><X /></Button>}
          </div>
          <Select value={entity} onValueChange={v => { setEntity(v); setPage(1) }}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="نوع رویداد" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه رویدادها</SelectItem>
              <SelectItem value="User">کاربر</SelectItem>
              <SelectItem value="Personnel">پرسنل</SelectItem>
              <SelectItem value="Contract">قرارداد</SelectItem>
              <SelectItem value="CreditRequest">اعتبار</SelectItem>
              <SelectItem value="Expense">هزینه</SelectItem>
              <SelectItem value="Supplier">فروشگاه</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardTable>
        <div className="divide-y divide-border">
          {isLoading ? Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3 animate-pulse">
              <div className="size-8 rounded-full bg-muted" />
              <div className="flex-1 space-y-1"><div className="h-4 bg-muted rounded w-48" /><div className="h-3 bg-muted rounded w-32" /></div>
            </div>
          )) : logs.map((log: { id: string; action: string; entity: string; description?: string; userEmail: string; createdAt: string }) => {
            const actionMeta = ACTION_LABELS[log.action] || { label: log.action, variant: 'outline' as const }
            return (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3 hover:bg-muted/30 transition-colors">
                <div className="size-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                  <Activity className="size-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{log.description || `${log.action} - ${log.entity}`}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{log.userEmail} · {new Date(log.createdAt).toLocaleString('fa-IR')}</div>
                </div>
                <Badge variant={actionMeta.variant} className="text-xs shrink-0">{actionMeta.label}</Badge>
              </div>
            )
          })}
          {!isLoading && logs.length === 0 && (
            <div className="p-2">
              <EmptyState
                title="هنوز رویدادی ثبت نشده"
                description="فعالیت‌های کاربران در اینجا نمایش داده می‌شود"
                illustration="10"
              />
            </div>
          )}
        </div>
      </CardTable>
      {totalPages > 1 && (
        <CardFooter className="flex items-center justify-between py-4 px-5">
          <span className="text-sm text-muted-foreground">مجموع: {total} رویداد</span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>قبلی</Button>
            <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>بعدی</Button>
          </div>
        </CardFooter>
      )}
    </Card>
  )
}
