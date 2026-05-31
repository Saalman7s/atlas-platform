// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/content.tsx
'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keen-icon'
import Link from 'next/link'
import { EditPayrollItemSheet } from './edit-payroll-item-sheet'
import { UploadPayslipImageSheet } from './upload-payslip-image-sheet'

interface PayrollItem {
  id: string
  imageUrl?: string | null
  monthlyPayroll: {
    id: string
    importMethod: 'excel' | 'image'
    contract: {
      id: string
      name: string
    }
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
}

interface PayrollItemContentProps {
  item: PayrollItem | undefined
  isLoading: boolean
}

const PayrollItemContent = ({ item, isLoading }: PayrollItemContentProps) => {
  const [editOpen, setEditOpen] = useState(false)
  const [uploadImageOpen, setUploadImageOpen] = useState(false)

  if (isLoading || !item) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-96 w-full" />
            </CardContent>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const isImageImport = item.monthlyPayroll?.importMethod === 'image'
  const formatNumber = (num: number | undefined | null) => {
    if (num === undefined || num === null) return '0'
    return num.toLocaleString('fa-IR')
  }

  const roundDown = (num: number | undefined | null) => {
    if (num === undefined || num === null) return 0
    return Math.floor(num / 1000) * 1000
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Content - 2/3 width */}
        <div className="lg:col-span-2 space-y-5">
          {isImageImport && item.imageUrl ? (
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
          ) : !isImageImport ? (
            <>
              <Card className="overflow-hidden">
                <CardHeader>
                  <CardTitle>اطلاعات دریافتی</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">روزهای کاری:</span>
                      <span className="font-medium">{formatNumber(item.workDays)} روز</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">حقوق پایه:</span>
                      <span className="font-medium">{formatNumber(item.baseWage)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">حقوق ماهانه:</span>
                      <span className="font-medium">{formatNumber(item.monthlySalary)}</span>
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
                      <span className="text-muted-foreground">مزایای اولاد:</span>
                      <span className="font-medium">{formatNumber(item.childrenBenefit)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">پاداش ازدواج:</span>
                      <span className="font-medium">{formatNumber(item.marriageBenefit)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">پاداش جذب:</span>
                      <span className="font-medium">{formatNumber(item.attractionBonus)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کار جمعه:</span>
                      <span className="font-medium">{formatNumber(item.fridayWorkAmount)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کار تعطیل:</span>
                      <span className="font-medium">{formatNumber(item.holidayWorkAmount)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">ماموریت:</span>
                      <span className="font-medium">{formatNumber(item.missionAmount)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">عیدی:</span>
                      <span className="font-medium">{formatNumber(item.eidBonus)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">پاداش سنوات:</span>
                      <span className="font-medium">{formatNumber(item.seniorityBonus)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">بن غذا:</span>
                      <span className="font-medium">{formatNumber(item.foodSupplement)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کمک غذا:</span>
                      <span className="font-medium">{formatNumber(item.foodAllowance)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کمک ورزش:</span>
                      <span className="font-medium">{formatNumber(item.sportsAllowance)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کمک ایاب و ذهاب:</span>
                      <span className="font-medium">{formatNumber(item.transportAllowance)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کمک مدرسه:</span>
                      <span className="font-medium">{formatNumber(item.schoolAllowance)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کمک مهدکودک:</span>
                      <span className="font-medium">{formatNumber(item.kindergartenAllowance)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">پاداش تولد:</span>
                      <span className="font-medium">{formatNumber(item.birthBonus)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">پاداش مذهبی:</span>
                      <span className="font-medium">{formatNumber(item.religiousBonus)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">پاداش فرهنگی:</span>
                      <span className="font-medium">{formatNumber(item.culturalBonus)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">اضافه کار:</span>
                      <span className="font-medium">{formatNumber(item.overtimeAmount)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border font-bold text-success">
                      <span>جمع دریافتی:</span>
                      <span>{formatNumber(item.totalIncome)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>کسورات</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">مالیات:</span>
                      <span className="font-medium">{formatNumber(item.incomeTax)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">بیمه:</span>
                      <span className="font-medium">{formatNumber(item.socialInsurance)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کمک:</span>
                      <span className="font-medium">{formatNumber(item.assistance)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">نفقه:</span>
                      <span className="font-medium">{formatNumber(item.alimony)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">مهریه:</span>
                      <span className="font-medium">{formatNumber(item.childSupport)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">کسر لباس:</span>
                      <span className="font-medium">{formatNumber(item.clothingDeduction)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border">
                      <span className="text-muted-foreground">بیمه تکمیلی:</span>
                      <span className="font-medium">{formatNumber(item.supplementaryInsuranceVoluntary + item.supplementaryInsuranceCommitted)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border font-bold text-destructive">
                      <span>جمع کسورات:</span>
                      <span>{formatNumber(item.totalDeductions)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>

        {/* Sidebar - 1/3 width */}
        <div className="space-y-5">
          {!isImageImport && <Card>
            <CardHeader>
              <CardTitle>خلاصه</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-success/10 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">جمع دریافتی</p>
                  <p className="text-xl font-bold text-success">
                    {formatNumber(roundDown(item.totalIncome))}
                  </p>
                </div>
                <div className="p-4 bg-destructive/10 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">جمع کسورات</p>
                  <p className="text-xl font-bold text-destructive">
                    {formatNumber(roundDown(item.totalDeductions))}
                  </p>
                </div>
                <div className="p-4 bg-primary/10 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">خالص حقوق</p>
                  <p className="text-2xl font-bold text-primary">
                    {formatNumber(roundDown(item.netPay))}
                  </p>
                </div>
                <div className="p-4 bg-info/10 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">خالص گازکارت</p>
                  <p className="text-2xl font-bold text-info">
                    {formatNumber(roundDown(item.gasCardNet))}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>}

          <Card>
            <CardHeader>
              <CardTitle>عملیات</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {item.monthlyPayroll.importMethod === 'excel' ? (
                <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setEditOpen(true)}
              >
                <KeenIcon icon="pencil" className="me-2" />
                ویرایش فیش
              </Button>
              ) : (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setUploadImageOpen(true)}
                >
                  <KeenIcon icon="file-up" className="me-2" />
                  آپلود تصویر جایگزین
                </Button>
              )}
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  window.open(`/dashboard/payroll-items/${item.id}/print`, '_blank')
                }}
              >
                <KeenIcon icon="printer" className="me-2" />
                چاپ فیش حقوقی
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <EditPayrollItemSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        itemId={item.id}
        defaultValues={{
          workDays: item.workDays,
          vacationDays: item.vacationDays,
          overtimeHours: item.overtimeHours,
          overtimeHourlyRate: item.overtimeHourlyRate,
          fridayWorkDays: item.fridayWorkDays,
          holidayWorkDays: item.holidayWorkDays,
          missionDays: item.missionDays,
          miscellaneous: item.miscellaneous,
          marriageBenefit: item.marriageBenefit,
          attractionBonusDays: item.attractionBonusDays,
          alimony: item.alimony,
          childSupport: item.childSupport,
          assistance: item.assistance,
          clothingDeduction: item.clothingDeduction,
          supplementaryInsuranceVoluntaryCount: item.supplementaryInsuranceVoluntaryCount,
          supplementaryInsuranceCommittedCount: item.supplementaryInsuranceCommittedCount,
          eidBonus: item.eidBonus,
          seniorityBonus: item.seniorityBonus,
          foodSupplement: item.foodSupplement,
          foodAllowance: item.foodAllowance,
          sportsAllowance: item.sportsAllowance,
          transportAllowance: item.transportAllowance,
          schoolAllowance: item.schoolAllowance,
          kindergartenAllowance: item.kindergartenAllowance,
          birthBonus: item.birthBonus,
          religiousBonus: item.religiousBonus,
          culturalBonus: item.culturalBonus,
        }}
        onSuccess={() => window.location.reload()}
      />

      <UploadPayslipImageSheet
        open={uploadImageOpen}
        onOpenChange={setUploadImageOpen}
        itemId={item.id}
      />
    </>
  )
}

export default PayrollItemContent
