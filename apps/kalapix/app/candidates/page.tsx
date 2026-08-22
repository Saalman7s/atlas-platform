'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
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
} from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import type { KalapixCandidate, PaginatedResult } from '@/lib/types'

const PAGE_SIZE = 24

function CandidateGrid({
  items,
  isLoading,
  isError,
  onApprove,
  onReject,
  onRevoke,
  isPending,
}: {
  items: KalapixCandidate[]
  isLoading: boolean
  isError: boolean
  onApprove?: (candidate: KalapixCandidate) => void
  onReject?: (candidate: KalapixCandidate) => void
  onRevoke?: (candidate: KalapixCandidate) => void
  isPending: boolean
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (isError) {
    return <EmptyState title="دریافت کاندیداها ناموفق بود" description="لطفاً بعداً دوباره تلاش کنید." />
  }

  if (items.length === 0) {
    return <EmptyState title="کاندیدایی یافت نشد" />
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {items.map((candidate) => (
        <Card key={candidate.id} className="overflow-hidden">
          <div className="aspect-square bg-muted flex items-center justify-center overflow-hidden">
            {candidate.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={candidate.imageUrl} alt={candidate.barcode} className="size-full object-cover" />
            ) : (
              <KeenIcon icon="picture" className="text-3xl text-muted-foreground" />
            )}
          </div>
          <CardContent className="flex flex-col gap-2 p-3">
            <span className="font-mono text-xs text-foreground truncate">{candidate.barcode}</span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground truncate">{candidate.productName ?? '—'}</span>
              <Badge variant="secondary" className="text-[10px] shrink-0">
                رتبه {candidate.rank}
              </Badge>
            </div>
            {onApprove && onReject && (
              <div className="flex items-center gap-2 mt-1">
                <Button size="sm" className="flex-1" disabled={isPending} onClick={() => onApprove(candidate)}>
                  تأیید
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  disabled={isPending}
                  onClick={() => onReject(candidate)}
                >
                  رد همه
                </Button>
              </div>
            )}
            {onRevoke && (
              <Button
                size="sm"
                variant="outline"
                className="mt-1"
                disabled={isPending}
                onClick={() => onRevoke(candidate)}
              >
                لغو تأیید
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default function CandidatesPage() {
  const [tab, setTab] = useState<'pending' | 'approved'>('pending')
  const [page, setPage] = useState(1)
  const { search, debouncedSearch, setSearch, resetSearch } = useDebouncedSearch()
  const queryClient = useQueryClient()

  const pendingQuery = useQuery({
    queryKey: ['kalapix', 'candidates', 'pending', page, debouncedSearch],
    queryFn: () =>
      kalapixRequest<PaginatedResult<KalapixCandidate>>(
        `candidates?page=${page}&limit=${PAGE_SIZE}${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''}`,
      ),
    enabled: tab === 'pending',
    placeholderData: keepPreviousData,
  })

  const approvedQuery = useQuery({
    queryKey: ['kalapix', 'candidates', 'approved', page],
    queryFn: () =>
      kalapixRequest<PaginatedResult<KalapixCandidate>>(`candidates/approved?page=${page}&limit=${PAGE_SIZE}`),
    enabled: tab === 'approved',
    placeholderData: keepPreviousData,
  })

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['kalapix', 'candidates'] })
  }

  const approveMutation = useMutation({
    mutationFn: (candidate: KalapixCandidate) =>
      kalapixRequest<{ ok: boolean; error?: string }>('candidates/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode: candidate.barcode, candidateIds: [candidate.id] }),
      }),
    onSuccess: (result) => {
      if (result.ok) {
        toast.success('تصویر تأیید شد')
        invalidateAll()
      } else {
        toast.error(result.error ?? 'تأیید ناموفق بود')
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const rejectMutation = useMutation({
    mutationFn: (candidate: KalapixCandidate) =>
      kalapixRequest<{ ok: boolean }>('candidates/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode: candidate.barcode }),
      }),
    onSuccess: () => {
      toast.success('کاندیداهای این بارکد رد شدند')
      invalidateAll()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const revokeMutation = useMutation({
    mutationFn: (candidate: KalapixCandidate) =>
      kalapixRequest<{ ok: boolean }>('candidates/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId: candidate.id }),
      }),
    onSuccess: () => {
      toast.success('تأیید تصویر لغو شد')
      invalidateAll()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const activeQuery = tab === 'pending' ? pendingQuery : approvedQuery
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
          </CardToolbar>
        </CardHeader>
        <CardContent>
          <CandidateGrid
            items={activeQuery.data?.items ?? []}
            isLoading={activeQuery.isLoading}
            isError={activeQuery.isError}
            isPending={isMutating}
            onApprove={tab === 'pending' ? (c) => approveMutation.mutate(c) : undefined}
            onReject={tab === 'pending' ? (c) => rejectMutation.mutate(c) : undefined}
            onRevoke={tab === 'approved' ? (c) => revokeMutation.mutate(c) : undefined}
          />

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
    </div>
  )
}
