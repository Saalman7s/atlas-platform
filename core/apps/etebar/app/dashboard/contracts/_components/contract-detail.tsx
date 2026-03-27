'use client'

import Link from 'next/link'
import { useContract } from '@/hooks/use-contracts'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/utils/format'
import { ContractStatusBadge, ContractTypeBadge } from './contract-status-badge'

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 py-3 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground sm:w-48 shrink-0">{label}</span>
      <span className="text-sm font-medium">{value ?? '—'}</span>
    </div>
  )
}

export function ContractDetail({ id }: { id: string }) {
  const { data, isLoading } = useContract(id)
  const contract = data?.data

  if (isLoading) {
    return (
      <>
        <Container><Skeleton className="h-16 w-full" /></Container>
        <Container><Skeleton className="h-64 w-full rounded-xl" /></Container>
      </>
    )
  }

  if (!contract) {
    return (
      <Container>
        <div className="card p-12 text-center text-muted-foreground">
          <KeenIcon icon="document" className="text-4xl mb-3 mx-auto block" />
          <p>قرارداد یافت نشد</p>
        </div>
      </Container>
    )
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{contract.contractNumber}</ToolbarTitle>
            <p className="text-sm text-muted-foreground">{contract.title}</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/contracts">
              <Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader><h3 className="font-semibold">اطلاعات قرارداد</h3></CardHeader>
            <CardContent>
              <Row label="شماره قرارداد" value={<span className="font-mono">{contract.contractNumber}</span>} />
              <Row label="عنوان" value={contract.title} />
              <Row label="نوع" value={<ContractTypeBadge type={contract.type} />} />
              <Row label="وضعیت" value={<ContractStatusBadge status={contract.status} />} />
              <Row label="تامین‌کننده" value={contract.supplier?.name} />
              <Row label="تاریخ شروع" value={contract.startDate ? new Date(contract.startDate).toLocaleDateString('fa-IR') : '—'} />
              <Row label="تاریخ پایان" value={contract.endDate ? new Date(contract.endDate).toLocaleDateString('fa-IR') : '—'} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><h3 className="font-semibold">اطلاعات مالی</h3></CardHeader>
            <CardContent>
              <Row label="حق عضویت ثابت" value={`${formatNumber(Number(contract.fixedFee))} ریال`} />
              <Row label="نرخ متغیر" value={`${contract.variableRate}%`} />
              <Row label="هزینه تبلیغات" value={`${formatNumber(Number(contract.advertisingFee))} ریال`} />
              <Row label="حداکثر اعتبار ماهانه" value={`${formatNumber(Number(contract.maxMonthlyCredit))} ریال`} />
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
