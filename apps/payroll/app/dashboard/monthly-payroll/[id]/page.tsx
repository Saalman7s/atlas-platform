// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx
'use client'

import { use, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { KeenIcon } from '@/components/ui/keen-icon'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import Link from 'next/link'
import { PayrollItemsTable } from './components/payroll-items-table'
import { BulkImageUploadSheet } from './components/bulk-image-upload-sheet'

interface MonthlyPayroll {
  id: string
  month: number
  year: number
  workDays: number
  status: string
  createdAt: string
  contract: {
    id: string
    name: string
    contractNumber?: string | null
    province?: string | null
    city: string
  }
  payrollItems: Array<{
    id: string
    workDays: number
    totalIncome: number
    totalDeductions: number
    netPay: number
    personnel: {
      id: string
      firstName: string
      lastName: string
      personnelCode: string
      nationalCode: string
    }
  }>
}

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  draft: { label: 'پیش‌نویس', variant: 'warning' },
  finalized: { label: 'نهایی شده', variant: 'info' },
  paid: { label: 'پرداخت شده', variant: 'success' },
}

const STATUS_TRANSITIONS: Record<string, { next: string; label: string }> = {
  draft: { next: 'finalized', label: 'نهایی کردن' },
  finalized: { next: 'paid', label: 'ثبت پرداخت' },
}

export default function MonthlyPayrollDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const [statusLoading, setStatusLoading] = useState(false)
  const [uploadSheetOpen, setUploadSheetOpen] = useState(false)

  const { data, isLoading, refetch } = useQuery<{ data: MonthlyPayroll }>({
    queryKey: ['monthly-payroll', id],
    queryFn: async () => {
      const response = await fetch(`/api/monthly-payroll/${id}`)
      const json = await response.json()
      console.log('API Response:', json)
      return json
    },
  })

  async function handleStatusChange(nextStatus: string) {
    setStatusLoading(true)
    try {
      await fetch(`/api/monthly-payroll/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      await refetch()
    } finally {
      setStatusLoading(false)
    }
  }

  if (isLoading) {
    return (
      <Container>
        <Skeleton className="h-32 w-full mb-6" />
        <Skeleton className="h-96 w-full" />
      </Container>
    )
  }

  const payroll = data?.data

  if (!payroll) {
    return (
      <Container>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">حقوق ماهانه یافت نشد</p>
          </CardContent>
        </Card>
      </Container>
    )
  }

  const totalIncome = payroll.payrollItems.reduce((sum, item) => sum + item.totalIncome, 0)
  const totalDeductions = payroll.payrollItems.reduce((sum, item) => sum + item.totalDeductions, 0)
  const totalNetPay = payroll.payrollItems.reduce((sum, item) => sum + item.netPay, 0)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/monthly-payroll">
                  <KeenIcon icon="arrow-right" className="size-4" />
                </Link>
              </Button>
              <div>
                <ToolbarTitle>
                  حقوق {monthNames[payroll.month - 1]} {payroll.year}
                </ToolbarTitle>
                <p className="text-sm text-muted-foreground">
                  {payroll.contract.contractNumber && `پیمان شماره ${payroll.contract.contractNumber} — `}
                  {payroll.contract.name}
                  {payroll.contract.province && ` — ${payroll.contract.province}`}
                  {payroll.contract.city && ` — ${payroll.contract.city}`}
                </p>
              </div>
            </div>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setUploadSheetOpen(true)}
            >
              <KeenIcon icon="file-up" className="me-2" />
              آپلود دسته‌ای تصویر
            </Button>
            <Badge
              variant={statusConfig[payroll.status]?.variant || 'info'}
              appearance="light"
            >
              {statusConfig[payroll.status]?.label || payroll.status}
            </Badge>
            {STATUS_TRANSITIONS[payroll.status] && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange(STATUS_TRANSITIONS[payroll.status].next)}
                disabled={statusLoading}
              >
                {statusLoading
                  ? <KeenIcon icon="loading" className="size-4 animate-spin" />
                  : <KeenIcon icon="check" className="size-4 me-2" />
                }
                {STATUS_TRANSITIONS[payroll.status].label}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = `/api/monthly-payroll/${id}/export`}
            >
              <KeenIcon icon="file-down" className="me-2" />
              دانلود اکسل
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-10 rounded-lg bg-primary/10">
                  <KeenIcon icon="people" className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">تعداد پرسنل</p>
                  <p className="text-xl font-semibold">{payroll.payrollItems.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-10 rounded-lg bg-success/10">
                  <KeenIcon icon="dollar" className="size-5 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">جمع دریافتی</p>
                  <p className="text-xl font-semibold">
                    {totalIncome.toLocaleString('fa-IR')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-10 rounded-lg bg-destructive/10">
                  <KeenIcon icon="minus-circle" className="size-5 text-destructive" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">جمع کسورات</p>
                  <p className="text-xl font-semibold">
                    {totalDeductions.toLocaleString('fa-IR')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-10 rounded-lg bg-info/10">
                  <KeenIcon icon="wallet" className="size-5 text-info" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">خالص پرداختی</p>
                  <p className="text-xl font-semibold">
                    {totalNetPay.toLocaleString('fa-IR')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <PayrollItemsTable payrollItems={payroll.payrollItems} />
      </Container>
      <BulkImageUploadSheet
        open={uploadSheetOpen}
        onOpenChange={setUploadSheetOpen}
        monthlyPayrollId={id}
        onSuccess={refetch}
      />
    </>
  )
}
