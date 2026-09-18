'use client'

import { useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import {
  Card,
  CardContent,
  Badge,
  Skeleton,
  EmptyState,
  KeenIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Button,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Container,
} from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import { ImageZoomDialog } from '@/components/image-zoom-dialog'
import { UnverifiedImageReview } from '@/components/images/unverified-review'
import type { KalapixImage, PaginatedResult } from '@/lib/types'

const PAGE_SIZE = 24

function ImageGallery() {
  const [page, setPage] = useState(1)
  const [source, setSource] = useState<'all' | 'local' | 'google' | 'snapp'>('all')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [zoomUrl, setZoomUrl] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['kalapix', 'images', page, source, verifiedOnly],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
      if (source !== 'all') params.set('source', source)
      if (verifiedOnly) params.set('verified', 'true')
      return kalapixRequest<PaginatedResult<KalapixImage>>(`images?${params.toString()}`)
    },
    placeholderData: keepPreviousData,
  })

  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Select
            value={source}
            onValueChange={(value) => {
              setSource(value as typeof source)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه‌ی منابع</SelectItem>
              <SelectItem value="local">محلی</SelectItem>
              <SelectItem value="google">گوگل</SelectItem>
              <SelectItem value="snapp">اسنپ</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant={verifiedOnly ? 'primary' : 'outline'}
            size="sm"
            onClick={() => {
              setVerifiedOnly((v) => !v)
              setPage(1)
            }}
          >
            <KeenIcon icon="verify" className="me-1.5" />
            فقط تأییدشده
          </Button>
        </CardContent>
      </Card>

      {query.isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-lg" />
          ))}
        </div>
      )}

      {query.isError && (
        <EmptyState title="دریافت تصاویر ناموفق بود" description="لطفاً بعداً دوباره تلاش کنید." />
      )}

      {!query.isLoading && !query.isError && items.length === 0 && (
        <EmptyState title="تصویری یافت نشد" description="فیلترهای دیگری را امتحان کنید." />
      )}

      {!query.isLoading && items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((image) => (
            <Card key={image.id} className="overflow-hidden">
              <div
                className="aspect-square bg-muted flex items-center justify-center overflow-hidden cursor-zoom-in"
                onClick={() => image.imageUrl && setZoomUrl(image.imageUrl)}
              >
                {image.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image.imageUrl} alt={image.barcode} className="size-full object-cover" />
                ) : (
                  <KeenIcon icon="picture" className="text-3xl text-muted-foreground" />
                )}
              </div>
              <CardContent className="flex items-center justify-between gap-2 p-3">
                <span className="font-mono text-xs text-foreground truncate">{image.barcode || '—'}</span>
                <Badge variant={image.verified ? 'success' : 'secondary'} className="text-[10px] shrink-0">
                  {image.verified ? 'تأییدشده' : 'تأییدنشده'}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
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

      <ImageZoomDialog src={zoomUrl} onOpenChange={(open) => !open && setZoomUrl(null)} />
    </div>
  )
}

export default function ImagesPage() {
  return (
    <Container className="flex flex-col gap-5">
      <Tabs defaultValue="gallery">
        <TabsList>
          <TabsTrigger value="gallery">گالری</TabsTrigger>
          <TabsTrigger value="unverified">بررسی دستی</TabsTrigger>
        </TabsList>
        <TabsContent value="gallery" className="mt-5">
          <ImageGallery />
        </TabsContent>
        <TabsContent value="unverified" className="mt-5">
          <UnverifiedImageReview />
        </TabsContent>
      </Tabs>
    </Container>
  )
}
