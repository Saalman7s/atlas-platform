'use client'

// Source: apps/ai-print/app/dashboard/orders/[id]/layout.tsx + page.tsx (pattern)

import { use, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Container, Card, CardHeader, CardTitle, CardContent, Badge, Button, KeenIcon, Skeleton } from '@atlas/ui'
import { Toolbar, ToolbarActions, ToolbarHeading } from '@/components/layout/toolbar'
import { kalapixRequest } from '@/lib/kalapix-client'
import { ImageZoomDialog } from '@/components/image-zoom-dialog'
import type { KalapixProductDetail } from '@/lib/types'

export default function ProductDetailPage({ params }: { params: Promise<{ barcode: string }> }) {
  const { barcode } = use(params)
  const router = useRouter()
  const [zoomUrl, setZoomUrl] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['kalapix', 'products', barcode],
    queryFn: () => kalapixRequest<KalapixProductDetail>(`products/${barcode}`),
    enabled: !!barcode,
  })

  if (query.isLoading) {
    return (
      <Container>
        <div className="flex flex-col gap-4 py-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full" />
        </div>
      </Container>
    )
  }

  if (query.isError || !query.data) {
    return (
      <Container>
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">محصول یافت نشد.</p>
          <Button variant="outline" onClick={() => router.push('/products')}>
            بازگشت به لیست محصولات
          </Button>
        </div>
      </Container>
    )
  }

  const product = query.data

  return (
    <>
      <Toolbar>
        <ToolbarHeading title={product.name || product.barcode} />
        <ToolbarActions>
          <Link href="/products">
            <Button variant="outline" size="sm">
              <KeenIcon icon="arrow-right" className="me-1.5" />
              بازگشت
            </Button>
          </Link>
        </ToolbarActions>
      </Toolbar>

      <Container className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>مشخصات محصول</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">بارکد</dt>
                  <dd className="font-mono text-sm text-foreground">{product.barcode}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">نام</dt>
                  <dd className="text-sm text-foreground">{product.name || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">دسته‌بندی</dt>
                  <dd className="text-sm text-foreground">{product.rawCategory || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">زیردسته</dt>
                  <dd className="text-sm text-foreground">{product.subcategory || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">برند</dt>
                  <dd className="text-sm text-foreground">{product.rawBrand || '—'}</dd>
                </div>
                {product.description && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">توضیحات</dt>
                    <dd className="text-sm text-foreground">{product.description}</dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>خلاصه تطبیق</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                <span className="text-xs text-muted-foreground">تعداد تصاویر تطبیق‌یافته</span>
                <span className="text-sm font-medium text-foreground">{product.matches.length}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>گالری تصاویر</CardTitle>
          </CardHeader>
          <CardContent>
            {product.matches.length === 0 ? (
              <p className="text-sm text-muted-foreground">تصویری برای این محصول ثبت نشده است.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {product.matches.map((match) => (
                  <div key={match.id} className="flex flex-col gap-2 rounded-lg border border-border p-2">
                    <div
                      className="aspect-square rounded-md bg-muted overflow-hidden flex items-center justify-center cursor-zoom-in"
                      onClick={() => match.image.imageUrl && setZoomUrl(match.image.imageUrl)}
                    >
                      {match.image.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={match.image.imageUrl}
                          alt={match.image.filename}
                          className="size-full object-cover"
                        />
                      ) : (
                        <KeenIcon icon="picture" className="text-3xl text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <Badge variant={match.image.verified ? 'success' : 'secondary'} className="text-[10px]">
                        {match.image.source}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        اسلات {match.slot} · {(match.confidence * 100).toFixed(0)}٪
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </Container>

      <ImageZoomDialog src={zoomUrl} onOpenChange={(open) => !open && setZoomUrl(null)} />
    </>
  )
}
