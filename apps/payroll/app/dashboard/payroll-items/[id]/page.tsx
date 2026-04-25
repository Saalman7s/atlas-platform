// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/page.tsx
'use client'

import { use, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keen-icon'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import Link from 'next/link'
import { EditPayrollItemSheet } from './components/edit-payroll-item-sheet'

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

interface PayrollItemDetail {
  id: string
  imageUrl?: string | null
  personnel: {
    id: string
    firstName: string
    lastName: string
    personnelCode: string
    nationalCode: string
  }
  workDays: number
  workDaysPercent: number
  vacationDays: number
  jobWage: number
  seniority: number
  baseWage: number
  monthlySalary: number
  workerBenefit: number
  housingBenefit: number
  childrenCount: number
  childrenBenefit: number
  overtimeHours: number
  overtimeHourlyRate: number
  overtimeAmount: number
  marriageBenefit: number
  attractionBonusDays: number
  attractionBonus: number
  attraction45: number
  attraction35: number
  fridayWorkDays: number
  fridayWorkAmount: number
  holidayWorkDays: number
  holidayWorkAmount: number
  missionDays: number
  missionAmount: number
  miscellaneous: number
  totalIncome: number
  incomeTax: number
  socialInsurance: number
  assistance: number
  clothingDeduction: number
  alimony: number
  childSupport: number
  supplementaryInsuranceVoluntaryCount: number
  supplementaryInsuranceVoluntary: number
  supplementaryInsuranceCommittedCount: number
  supplementaryInsuranceCommitted: number
  totalDeductions: number
  netPay: number
  eidBonus: number
  seniorityBonus: number
  bankAccount: string
  foodSupplement: number
  foodAllowance: number
  sportsAllowance: number
  transportAllowance: number
  schoolAllowance: number
  kindergartenAllowance: number
  birthBonus: number
  religiousBonus: number
  gasCardTotal: number
  bonCardTotal: number
  culturalBonus: number
  gasCardGrandTotal: number
  gasCardTax: number
  gasCardDeductions: number
  gasCardNet: number
  monthlyPayroll: {
    id: string
    month: number
    year: number
    workDays: number
    contract: {
      name: string
      city: string
    }
  }
}

export default function PayrollItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)

  const [editOpen, setEditOpen] = useState(false)

  const { data, isLoading, refetch } = useQuery<{ data: PayrollItemDetail }>({
    queryKey: ['payroll-item', id],
    queryFn: () => fetch(`/api/payroll-items/${id}`).then((r) => r.json()),
  })

  if (isLoading) {
    return (
      <Container>
        <Skeleton className="h-32 w-full mb-6" />
        <Skeleton className="h-96 w-full" />
      </Container>
    )
  }

  const item = data?.data

  if (!item) {
    return (
      <Container>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">فیش حقوقی یافت نشد</p>
          </CardContent>
        </Card>
      </Container>
    )
  }

  const formatNumber = (num: number | undefined | null) => {
    if (num === undefined || num === null) return '0'
    return num.toLocaleString('fa-IR')
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/dashboard/monthly-payroll/${item.monthlyPayroll.id}`}>
                  <KeenIcon icon="arrow-right" className="size-4" />
                </Link>
              </Button>
              <div>
                <ToolbarTitle>
                  فیش حقوقی {item.personnel.firstName} {item.personnel.lastName}
                </ToolbarTitle>
                <p className="text-sm text-muted-foreground">
                  {monthNames[item.monthlyPayroll.month - 1]} {item.monthlyPayroll.year} - {item.monthlyPayroll.contract.name}
                </p>
              </div>
            </div>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <KeenIcon icon="pencil" className="me-2" />
              ویرایش
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/dashboard/payroll-items/${id}/print`}>
                <KeenIcon icon="printer" className="me-2" />
                چاپ فیش حقوقی
              </Link>
            </Button>
            <Button variant="outline" size="sm">
              <KeenIcon icon="printer" className="me-2" />
              چاپ سریع
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        {/* Conditional rendering: show image if exists, else show tables */}
        {item.imageUrl ? (
          <Card>
            <CardHeader>
              <CardTitle>فیش حقوقی (تصویر)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center">
                <img
                  src={item.imageUrl}
                  alt="فیش حقوقی"
                  className="max-w-full h-auto border border-border rounded-lg"
                />
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>اطلاعات پرسنلی</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">نام:</span>
                <span className="font-medium">{item.personnel.firstName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">نام خانوادگی:</span>
                <span className="font-medium">{item.personnel.lastName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">کد پرسنلی:</span>
                <span className="font-medium">{item.personnel.personnelCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">کد ملی:</span>
                <span className="font-medium">{item.personnel.nationalCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">وضعیت تاهل:</span>
                <span className="font-medium">{item.marriageBenefit > 0 ? 'متاهل' : 'مجرد'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">تعداد فرزند:</span>
                <span className="font-medium">{item.childrenCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">شماره حساب:</span>
                <span className="font-medium text-sm break-all">{item.bankAccount}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>اطلاعات کاری</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">روز کار:</span>
                <span className="font-medium">{item.workDays} روز</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">درصد کار:</span>
                <span className="font-medium">{item.workDaysPercent}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">مرخصی:</span>
                <span className="font-medium">{item.vacationDays} روز</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">سنوات:</span>
                <span className="font-medium">{item.seniority}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">ساعت اضافه‌کار:</span>
                <span className="font-medium">{item.overtimeHours} ساعت</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>خلاصه مالی</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">جمع درآمد:</span>
                <span className="font-medium text-success">{formatNumber(item.totalIncome)} ریال</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">جمع کسورات:</span>
                <span className="font-medium text-destructive">{formatNumber(item.totalDeductions)} ریال</span>
              </div>
              <div className="h-px bg-border my-2"></div>
              <div className="flex justify-between">
                <span className="text-lg font-semibold">خالص پرداختی:</span>
                <span className="text-lg font-bold text-primary">{formatNumber(item.netPay)} ریال</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>جزئیات درآمد</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">حقوق پایه:</span>
                <span className="font-medium">{formatNumber(item.baseWage)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">حقوق ماهانه:</span>
                <span className="font-medium">{formatNumber(item.monthlySalary)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">حق شغل:</span>
                <span className="font-medium">{formatNumber(item.jobWage)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مزایای کارگری:</span>
                <span className="font-medium">{formatNumber(item.workerBenefit)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مزایای مسکن:</span>
                <span className="font-medium">{formatNumber(item.housingBenefit)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مزایای فرزند:</span>
                <span className="font-medium">{formatNumber(item.childrenBenefit)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مزایای ازدواج:</span>
                <span className="font-medium">{formatNumber(item.marriageBenefit)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">اضافه‌کار ({item.overtimeHours} ساعت):</span>
                <span className="font-medium">{formatNumber(item.overtimeAmount)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">جذب ({item.attractionBonusDays} روز):</span>
                <span className="font-medium">{formatNumber(item.attractionBonus)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">جذب 45%:</span>
                <span className="font-medium">{formatNumber(item.attraction45)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">جذب 35%:</span>
                <span className="font-medium">{formatNumber(item.attraction35)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">کار جمعه ({item.fridayWorkDays} روز):</span>
                <span className="font-medium">{formatNumber(item.fridayWorkAmount)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">کار تعطیل ({item.holidayWorkDays} روز):</span>
                <span className="font-medium">{formatNumber(item.holidayWorkAmount)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">ماموریت ({item.missionDays} روز):</span>
                <span className="font-medium">{formatNumber(item.missionAmount)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">متفرقه:</span>
                <span className="font-medium">{formatNumber(item.miscellaneous)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">عیدی:</span>
                <span className="font-medium">{formatNumber(item.eidBonus)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">پاداش سنوات:</span>
                <span className="font-medium">{formatNumber(item.seniorityBonus)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>جزئیات کسورات</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مالیات:</span>
                <span className="font-medium">{formatNumber(item.incomeTax)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">بیمه تامین اجتماعی:</span>
                <span className="font-medium">{formatNumber(item.socialInsurance)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">کمک:</span>
                <span className="font-medium">{formatNumber(item.assistance)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">کسر لباس:</span>
                <span className="font-medium">{formatNumber(item.clothingDeduction)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">نفقه:</span>
                <span className="font-medium">{formatNumber(item.alimony)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">حضانت:</span>
                <span className="font-medium">{formatNumber(item.childSupport)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">بیمه تکمیلی اختیاری ({item.supplementaryInsuranceVoluntaryCount}):</span>
                <span className="font-medium">{formatNumber(item.supplementaryInsuranceVoluntary)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">بیمه تکمیلی متعهد ({item.supplementaryInsuranceCommittedCount}):</span>
                <span className="font-medium">{formatNumber(item.supplementaryInsuranceCommitted)}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>مزایای رفاهی (گازکارت)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مکمل غذایی:</span>
                <span className="font-medium">{formatNumber(item.foodSupplement)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">بن غذا:</span>
                <span className="font-medium">{formatNumber(item.foodAllowance)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">ورزش:</span>
                <span className="font-medium">{formatNumber(item.sportsAllowance)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">ایاب و ذهاب:</span>
                <span className="font-medium">{formatNumber(item.transportAllowance)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مدرسه:</span>
                <span className="font-medium">{formatNumber(item.schoolAllowance)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مهدکودک:</span>
                <span className="font-medium">{formatNumber(item.kindergartenAllowance)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">تولد:</span>
                <span className="font-medium">{formatNumber(item.birthBonus)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مذهبی:</span>
                <span className="font-medium">{formatNumber(item.religiousBonus)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">فرهنگی:</span>
                <span className="font-medium">{formatNumber(item.culturalBonus)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">جمع گازکارت:</span>
                <span className="font-medium">{formatNumber(item.gasCardTotal)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">جمع بن کارت:</span>
                <span className="font-medium">{formatNumber(item.bonCardTotal)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">جمع کل گازکارت:</span>
                <span className="font-medium text-success">{formatNumber(item.gasCardGrandTotal)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">مالیات گازکارت:</span>
                <span className="font-medium text-destructive">{formatNumber(item.gasCardTax)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">کسورات گازکارت:</span>
                <span className="font-medium text-destructive">{formatNumber(item.gasCardDeductions)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">خالص گازکارت:</span>
                <span className="font-medium text-success">{formatNumber(item.gasCardNet)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
          </>
        )}
      </Container>

      <EditPayrollItemSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        itemId={id}
        defaultValues={{
          workDays: item.workDays,
          vacationDays: item.vacationDays,
          overtimeHours: item.overtimeHours,
          overtimeHourlyRate: item.overtimeHourlyRate,
          fridayWorkDays: item.fridayWorkDays,
          holidayWorkDays: item.holidayWorkDays,
          missionDays: item.missionDays,
          miscellaneous: item.miscellaneous,
          alimony: item.alimony,
          childSupport: item.childSupport,
          assistance: item.assistance,
        }}
        onSuccess={() => refetch()}
      />
    </>
  )
}
