'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, CheckCircle, AlertCircle, Clock } from 'lucide-react'
import { useInstallment, useUpdateInstallmentStatus } from '@/hooks/use-installments'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { InstallmentStatusBadge } from '../_components/installment-status-badge'
import { formatNumber } from '@/lib/utils/format'
import { Skeleton } from '@/components/ui/skeleton'

export default function InstallmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { data, isLoading } = useInstallment(id)
  const updateStatus = useUpdateInstallmentStatus()
  const item = data?.data

  async function handlePay() {
    await updateStatus.mutateAsync({
      id,
      status: 'PAID',
      paidAmount: Number(item.installmentValue),
      paidDate: new Date().toISOString(),
    })
    router.refresh()
  }

  if (isLoading) {
    return (
      <>
        <Container><Toolbar><ToolbarHeading><ToolbarTitle><Skeleton className="h-6 w-48" /></ToolbarTitle></ToolbarHeading></Toolbar></Container>
        <Container><Skeleton className="h-64 w-full rounded-xl" /></Container>
      </>
    )
  }

  if (!item) return null

  const fields = [
    { label: 'شماره فاکتور', value: item.invoiceNumber },
    { label: 'تاریخ فاکتور', value: item.invoiceDate ? new Date(item.invoiceDate).toLocaleDateString('fa-IR') : '-' },
    { label: 'مبلغ کل', value: formatNumber(Number(item.totalAmount)) + ' ریال' },
    { label: 'پیش‌پرداخت', value: formatNumber(Number(item.downPayment)) + ' ریال' },
    { label: 'مانده', value: formatNumber(Number(item.remainingAmount)) + ' ریال' },
    { label: 'تعداد اقساط', value: item.installmentCount + ' قسط' },
    { label: 'مبلغ هر قسط', value: formatNumber(Number(item.installmentValue)) + ' ریال' },
    { label: 'مبلغ این ماه', value: formatNumber(Number(item.monthAmount)) + ' ریال' },
    { label: 'ماه جاری', value: item.currentMonth + ' از ' + item.installmentCount },
    { label: 'مبلغ پرداخت‌شده', value: formatNumber(Number(item.paidAmount)) + ' ریال' },
    { label: 'کد پیکسد', value: item.pxdCode || '-' },
  ]

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>
              <span className="flex items-center gap-2">
                <Link href="/dashboard/installments" className="text-muted-foreground hover:text-foreground">
                  <ArrowRight className="h-5 w-5" />
                </Link>
                جزئیات قسط
              </span>
            </ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            {(item.status === 'PENDING' || item.status === 'OVERDUE') && (
              <Button onClick={handlePay} disabled={updateStatus.isPending}>
                <CheckCircle className="h-4 w-4 me-2" />
                {updateStatus.isPending ? 'در حال ثبت...' : 'ثبت پرداخت'}
              </Button>
            )}
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="px-6 py-4 border-b border-border flex items-center gap-3">
                <span className="font-semibold">اطلاعات قسط</span>
                <InstallmentStatusBadge status={item.status} />
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                  {fields.map(f => (
                    <div key={f.label}>
                      <div className="text-xs text-muted-foreground mb-1">{f.label}</div>
                      <div className="font-medium text-sm">{f.value}</div>
                    </div>
                  ))}
                  {item.description && (
                    <div className="col-span-2">
                      <div className="text-xs text-muted-foreground mb-1">توضیحات</div>
                      <div className="text-sm">{item.description}</div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="space-y-5">
            {item.personnel && (
              <Card>
                <CardHeader className="px-5 py-4 border-b border-border font-semibold text-sm">پرسنل</CardHeader>
                <CardContent className="p-5">
                  <Link href={`/dashboard/personnel/${item.personnel.id}`} className="flex items-center gap-3 hover:text-primary">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                      {item.personnel.firstName[0]}
                    </div>
                    <div>
                      <div className="font-medium">{item.personnel.firstName} {item.personnel.lastName}</div>
                      <div className="text-xs text-muted-foreground">{item.personnel.personnelCode}</div>
                    </div>
                  </Link>
                </CardContent>
              </Card>
            )}
            {item.supplier && (
              <Card>
                <CardHeader className="px-5 py-4 border-b border-border font-semibold text-sm">تامین‌کننده</CardHeader>
                <CardContent className="p-5">
                  <Link href={`/dashboard/suppliers/${item.supplier.id}`} className="flex items-center gap-3 hover:text-primary">
                    <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center text-warning font-semibold text-sm">
                      {item.supplier.name[0]}
                    </div>
                    <div>
                      <div className="font-medium">{item.supplier.name}</div>
                      <div className="text-xs text-muted-foreground">{item.supplier.code}</div>
                    </div>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </Container>
    </>
  )
}
