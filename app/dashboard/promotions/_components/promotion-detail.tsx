'use client'

import Link from 'next/link'
import { usePromotion } from '@/hooks/use-promotions'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/utils/format'
import { PromotionStatusBadge, PromotionTypeBadge, PromotionChannelBadge } from './promotion-status-badge'

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 py-3 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground sm:w-44 shrink-0">{label}</span>
      <span className="text-sm font-medium">{value ?? '—'}</span>
    </div>
  )
}

export function PromotionDetail({ id }: { id: string }) {
  const { data, isLoading } = usePromotion(id)
  const promotion = data?.data

  if (isLoading) {
    return (
      <>
        <Container><Skeleton className="h-16 w-full" /></Container>
        <Container><Skeleton className="h-64 w-full rounded-xl" /></Container>
      </>
    )
  }
  if (!promotion) {
    return (
      <Container>
        <div className="card p-12 text-center text-muted-foreground">
          <KeenIcon icon="abstract-14" className="text-4xl mb-3 mx-auto block" />
          <p>تبلیغ یافت نشد</p>
        </div>
      </Container>
    )
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{promotion.title}</ToolbarTitle>
            <p className="text-sm text-muted-foreground font-mono">{promotion.code}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/promotions">
              <Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader><h3 className="font-semibold">اطلاعات تبلیغ</h3></CardHeader>
            <CardContent>
              <Row label="کد" value={<span className="font-mono">{promotion.code}</span>} />
              <Row label="عنوان" value={promotion.title} />
              <Row label="نوع" value={<PromotionTypeBadge type={promotion.type} />} />
              <Row label="کانال" value={<PromotionChannelBadge channel={promotion.channel} />} />
              <Row label="وضعیت" value={<PromotionStatusBadge status={promotion.status} />} />
              <Row label="تاریخ شروع" value={promotion.startDate ? new Date(promotion.startDate).toLocaleDateString('fa-IR') : '—'} />
              <Row label="تاریخ پایان" value={promotion.endDate ? new Date(promotion.endDate).toLocaleDateString('fa-IR') : '—'} />
              <Row label="توضیحات" value={promotion.description} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><h3 className="font-semibold">اطلاعات مالی</h3></CardHeader>
            <CardContent>
              <Row label="بودجه" value={`${formatNumber(Number(promotion.budget))} ریال`} />
              <Row label="هزینه شده" value={`${formatNumber(Number(promotion.spentAmount))} ریال`} />
              {promotion.expectedROI != null && <Row label="ROI پیش‌بینی" value={`${promotion.expectedROI}%`} />}
              {promotion.actualROI != null && <Row label="ROI واقعی" value={`${promotion.actualROI}%`} />}
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
