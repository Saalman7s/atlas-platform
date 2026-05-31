// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-profile.tsx
'use client'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keen-icon'

interface MonthlyPayroll {
  id: string
  month: number
  year: number
  importMethod?: string
  workDays: number
  status: string
  contract: {
    id: string
    name: string
    contractNumber?: string | null
    province?: string | null
    city: string
  }
  payrollItems?: Array<{
    id: string
    totalIncome: number
    totalDeductions: number
    netPay: number
    gasCardNet: number
  }>
}

interface PayrollSummaryProps {
  payroll: MonthlyPayroll | undefined
  isLoading: boolean
}

const PayrollSummary = ({ payroll, isLoading }: PayrollSummaryProps) => {
  if (isLoading || !payroll) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const importMethod = payroll.importMethod || 'excel'
  const personnelCount = payroll.payrollItems?.length || 0

  // برای دوره‌های تصویری، فقط تعداد پرسنل و وضعیت نمایش داده می‌شود
  if (importMethod === 'image') {
    return (
      <div className="grid grid-cols-1 gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              تعداد پرسنل
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center size-12 rounded-lg bg-primary/10">
                <KeenIcon icon="people" className="size-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {personnelCount.toLocaleString('fa-IR')}
                </p>
                <p className="text-xs text-muted-foreground">نفر</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // برای دوره‌های Excel، همه کارت‌ها نمایش داده می‌شوند
  const totalIncome = payroll.payrollItems?.reduce((sum, item) => sum + item.totalIncome, 0) || 0
  const totalDeductions = payroll.payrollItems?.reduce((sum, item) => sum + item.totalDeductions, 0) || 0
  const totalNetPay = payroll.payrollItems?.reduce((sum, item) => sum + item.netPay, 0) || 0
  const totalGasCardNet = payroll.payrollItems?.reduce((sum, item) => sum + item.gasCardNet, 0) || 0

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">
            جمع دریافتی
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center size-12 rounded-lg bg-success/10">
              <KeenIcon icon="dollar" className="size-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {totalIncome.toLocaleString('fa-IR')}
              </p>
              <p className="text-xs text-muted-foreground">ریال</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">
            جمع کسورات
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center size-12 rounded-lg bg-destructive/10">
              <KeenIcon icon="minus-circle" className="size-6 text-destructive" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {totalDeductions.toLocaleString('fa-IR')}
              </p>
              <p className="text-xs text-muted-foreground">ریال</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">
            خالص حقوق
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center size-12 rounded-lg bg-info/10">
              <KeenIcon icon="wallet" className="size-6 text-info" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {totalNetPay.toLocaleString('fa-IR')}
              </p>
              <p className="text-xs text-muted-foreground">ریال</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">
            خالص گازکارت
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center size-12 rounded-lg bg-primary/10">
              <KeenIcon icon="gas-station" className="size-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {totalGasCardNet.toLocaleString('fa-IR')}
              </p>
              <p className="text-xs text-muted-foreground">ریال</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default PayrollSummary
