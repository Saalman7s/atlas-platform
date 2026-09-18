'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Card,
  CardHeader,
  CardHeading,
  CardContent,
  Badge,
  Button,
  Skeleton,
  EmptyState,
  KeenIcon,
  Container,
} from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import { ImageZoomDialog } from '@/components/image-zoom-dialog'
import type { KalapixSnappMatch, PaginatedResult } from '@/lib/types'

const PAGE_SIZE = 20

function snappProductUrl(snappId: number): string {
  return `https://snapp.market/product/${snappId}`
}

export default function SnappMatchesPage() {
  const [page, setPage] = useState(1)
  const [zoomUrl, setZoomUrl] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const pendingQuery = useQuery({
    queryKey: ['kalapix', 'snapp-matches', page],
    queryFn: () =>
      kalapixRequest<PaginatedResult<KalapixSnappMatch>>(`snapp-matches?page=${page}&limit=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['kalapix', 'snapp-matches'] })

  const confirmMutation = useMutation({
    mutationFn: (match: KalapixSnappMatch) =>
      kalapixRequest<{ ok: boolean; error?: string }>('snapp-matches/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId: match.id }),
      }),
    onSuccess: (result) => {
      if (result.ok) {
        toast.success('تطبیق اسنپ تأیید شد')
      } else {
        toast.error(result.error ?? 'تأیید ناموفق بود')
      }
      invalidate()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const rejectMutation = useMutation({
    mutationFn: (match: KalapixSnappMatch) =>
      kalapixRequest<{ ok: boolean }>('snapp-matches/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId: match.id }),
      }),
    onSuccess: () => {
      toast.success('تطبیق اسنپ رد شد')
      invalidate()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const total = pendingQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const isPending = confirmMutation.isPending || rejectMutation.isPending

  return (
    <Container className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardHeading>تطبیق‌های اسنپ در انتظار تأیید</CardHeading>
        </CardHeader>
        <CardContent>
          {pendingQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full rounded-lg" />
              ))}
            </div>
          ) : pendingQuery.isError ? (
            <EmptyState title="دریافت تطبیق‌ها ناموفق بود" description="لطفاً بعداً دوباره تلاش کنید." />
          ) : (pendingQuery.data?.items.length ?? 0) === 0 ? (
            <EmptyState title="تطبیق در انتظاری وجود ندارد" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingQuery.data!.items.map((match) => (
                <Card key={match.id} className="overflow-hidden">
                  <div
                    className="aspect-video bg-muted flex items-center justify-center overflow-hidden cursor-zoom-in"
                    onClick={() => match.imageUrl && setZoomUrl(match.imageUrl)}
                  >
                    {match.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={match.imageUrl} alt={match.snappTitle} className="size-full object-cover" />
                    ) : (
                      <KeenIcon icon="picture" className="text-3xl text-muted-foreground" />
                    )}
                  </div>
                  <CardContent className="flex flex-col gap-2 p-3">
                    <span className="font-mono text-xs text-foreground truncate">{match.barcode}</span>
                    <span className="text-sm text-foreground truncate">{match.wcName || '—'}</span>
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={snappProductUrl(match.snappId)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-primary hover:underline truncate"
                      >
                        🔗 {match.snappTitle}
                      </a>
                      <Badge variant="secondary" className="text-[10px] shrink-0">
                        امتیاز {match.matchScore.toFixed(2)}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      {match.brandTitle && <span>🏷 {match.brandTitle}</span>}
                      {match.categoryTitle && <span>📂 {match.categoryTitle}</span>}
                      {match.subcategoryTitle && <span>└ {match.subcategoryTitle}</span>}
                      {match.productEntity && <span>📦 {match.productEntity}</span>}
                    </div>
                    {match.description && (
                      <p className="rounded border border-border p-2 text-[11px] text-muted-foreground line-clamp-3">
                        {match.description}
                      </p>
                    )}
                    {match.minPrice > 0 && (
                      <span className="text-xs font-medium text-foreground">
                        {match.minPrice.toLocaleString('fa-IR')} تومان
                      </span>
                    )}
                    <div className="flex items-center gap-2 mt-1">
                      <Button
                        size="sm"
                        className="flex-1"
                        disabled={isPending}
                        onClick={() => confirmMutation.mutate(match)}
                      >
                        تأیید
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        disabled={isPending}
                        onClick={() => rejectMutation.mutate(match)}
                      >
                        رد
                      </Button>
                    </div>
                  </CardContent>
                </Card>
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
    </Container>
  )
}
