// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/content.tsx
'use client'

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keen-icon'
import Link from 'next/link'

interface PayrollItem {
  id: string
  imageUrl?: string | null
  monthlyPayroll?: {
    id: string
    importMethod: 'excel' | 'image'
    contract?: {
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
                    <span className="text-muted-foreground">پاداش جذب:</span>
                    <span className="font-medium">{formatNumber(item.attractionBonus)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">اضافه کار:</span>
                    <span className="font-medium">{formatNumber(item.overtimeAmount)}</span>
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
                    <span className="text-muted-foreground">متفرقه:</span>
                    <span className="font-medium">{formatNumber(item.miscellaneous)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b-2 border-primary/20 bg-primary/5 px-3 -mx-3">
                    <span className="font-semibold">جمع دریافتی:</span>
                    <span className="font-bold text-primary">{formatNumber(item.totalIncome)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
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
                    <span className="text-muted-foreground">لباس:</span>
                    <span className="font-medium">{formatNumber(item.clothingDeduction)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">نفقه:</span>
                    <span className="font-medium">{formatNumber(item.alimony)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">حق اولاد:</span>
                    <span className="font-medium">{formatNumber(item.childSupport)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">بیمه تکمیلی اختیاری:</span>
                    <span className="font-medium">{formatNumber(item.supplementaryInsuranceVoluntary)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">بیمه تکمیلی متعهد:</span>
                    <span className="font-medium">{formatNumber(item.supplementaryInsuranceCommitted)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b-2 border-destructive/20 bg-destructive/5 px-3 -mx-3">
                    <span className="font-semibold">جمع کسورات:</span>
                    <span className="font-bold text-destructive">{formatNumber(item.totalDeductions)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {(item.eidBonus || item.seniorityBonus || item.foodSupplement || item.foodAllowance || 
              item.sportsAllowance || item.transportAllowance || item.schoolAllowance || 
              item.kindergartenAllowance || item.birthBonus || item.religiousBonus || item.culturalBonus) ? (
              <Card className="overflow-hidden">
                <CardHeader>
                  <CardTitle>سایر مزایا</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {item.eidBonus > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">عیدی:</span>
                        <span className="font-medium">{formatNumber(item.eidBonus)}</span>
                      </div>
                    )}
                    {item.seniorityBonus > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">پاداش سنوات:</span>
                        <span className="font-medium">{formatNumber(item.seniorityBonus)}</span>
                      </div>
                    )}
                    {item.foodSupplement > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">بن غذا:</span>
                        <span className="font-medium">{formatNumber(item.foodSupplement)}</span>
                      </div>
                    )}
                    {item.foodAllowance > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">کمک هزینه غذا:</span>
                        <span className="font-medium">{formatNumber(item.foodAllowance)}</span>
                      </div>
                    )}
                    {item.sportsAllowance > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">کمک هزینه ورزش:</span>
                        <span className="font-medium">{formatNumber(item.sportsAllowance)}</span>
                      </div>
                    )}
                    {item.transportAllowance > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">کمک هزینه ایاب و ذهاب:</span>
                        <span className="font-medium">{formatNumber(item.transportAllowance)}</span>
                      </div>
                    )}
                    {item.schoolAllowance > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">کمک هزینه مدرسه:</span>
                        <span className="font-medium">{formatNumber(item.schoolAllowance)}</span>
                      </div>
                    )}
                    {item.kindergartenAllowance > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">کمک هزینه مهدکودک:</span>
                        <span className="font-medium">{formatNumber(item.kindergartenAllowance)}</span>
                      </div>
                    )}
                    {item.birthBonus > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">پاداش تولد:</span>
                        <span className="font-medium">{formatNumber(item.birthBonus)}</span>
                      </div>
                    )}
                    {item.religiousBonus > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">پاداش مذهبی:</span>
                        <span className="font-medium">{formatNumber(item.religiousBonus)}</span>
                      </div>
                    )}
                    {item.culturalBonus > 0 && (
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-muted-foreground">پاداش فرهنگی:</span>
                        <span className="font-medium">{formatNumber(item.culturalBonus)}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </>
        ) : null}
      </div>

      {/* Sidebar - 1/3 width */}
      <div className="space-y-5">
        {!isImageImport && (
          <Card>
          <CardHeader>
            <CardTitle>خلاصه مالی</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-border">
                <span className="text-sm text-muted-foreground">جمع دریافتی</span>
                <span className="font-semibold text-success">
                  {formatNumber(roundDown(item.totalIncome))}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-border">
                <span className="text-sm text-muted-foreground">جمع کسورات</span>
                <span className="font-semibold text-destructive">
                  {formatNumber(roundDown(item.totalDeductions))}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 bg-primary/10 rounded-lg px-4">
                <span className="font-semibold">خالص حقوق</span>
                <span className="font-bold text-lg text-primary">
                  {formatNumber(roundDown(item.netPay))}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 bg-info/10 rounded-lg px-4 mt-3">
                <span className="font-semibold">خالص گازکارت</span>
                <span className="font-bold text-lg text-info">
                  {formatNumber(roundDown(item.gasCardNet))}
                </span>
              </div>
            </div>
          </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>عملیات</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              variant="primary"
              className="w-full justify-start"
              onClick={() => {
                window.open(`/portal/payslips/${item.id}/print`, '_blank')
              }}
            >
              <KeenIcon icon="printer" className="me-2" />
              چاپ فیش حقوقی
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default PayrollItemContent
