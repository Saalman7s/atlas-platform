'use client'

import Link from 'next/link'
import { useCredit } from '@/hooks/use-credits'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/utils/format'
import { CreditStatusBadge } from './credit-status-badge'

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 py-3 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground sm:w-44 shrink-0">{label}</span>
      <span className="text-sm font-medium">{value ?? '—'}</span>
    </div>
  )
}

export function CreditDetail({ id }: { id: string }) {
  const { data, isLoading } = useCredit(id)
  const credit = data?.data

  if (isLoading) {
    return (
      <>
        <Container><Skeleton className="h-16 w-full" /></Container>
        <Container><Skeleton className="h-64 w-full rounded-xl" /></Container>
      </>
    )
  }
  if (!credit) {
    return (
      <Container>
        <div className="card p-12 text-center text-muted-foreground">
          <KeenIcon icon="document" className="text-4xl mb-3 mx-auto block" />
          <p>اعتبار یافت نشد</p>
        </div>
      </Container>
    )
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{credit.creditNumber}</ToolbarTitle>
            <p className="text-sm text-muted-foreground">{credit.creditType}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/credits">
              <Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader><h3 className="font-semibold">اطلاعات اعتبار</h3></CardHeader>
            <CardContent>
              <Row label="شماره اعتبار" value={<span className="font-mono">{credit.creditNumber}</span>} />
              <Row label="پرسنل" value={credit.personnel ? `${credit.personnel.firstName} ${credit.personnel.lastName}` : '—'} />
              <Row label="تأمین‌کننده" value={credit.supplier?.name} />
              <Row label="وضعیت" value={<CreditStatusBadge status={credit.status} />} />
              <Row label="تاریخ شروع" value={credit.startDate ? new Date(credit.startDate).toLocaleDateString('fa-IR') : '—'} />
              <Row label="تاریخ پایان" value={credit.endDate ? new Date(credit.endDate).toLocaleDateString('fa-IR') : '—'} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><h3 className="font-semibold">اطلاعات مالی</h3></CardHeader>
            <CardContent>
              <Row label="مبلغ اعتبار" value={`${formatNumber(Number(credit.totalAmount ?? credit.monthlyLimit))} ریال`} />
              <Row label="بدهی جاری" value={`${formatNumber(Number(credit.currentDebt))} ریال`} />
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
