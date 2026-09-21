// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/saas-users/page.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Button, Input, Card, CardHeader, CardTitle, CardContent, Badge, Separator, Skeleton } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { monthName } from '@/lib/payslip'

function formatNumber(n: number) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n))
}

interface PayrollItemData {
  id: string
  imageUrl?: string | null
  workDays: number
  workDaysPercent: number
  vacationDays: number
  overtimeHours: number
  fridayWorkDays: number
  holidayWorkDays: number
  missionDays: number
  jobWage: number
  seniority: number
  baseWage: number
  monthlySalary: number
  workerBenefit: number
  housingBenefit: number
  childrenCount: number
  childrenBenefit: number
  overtimeAmount: number
  marriageBenefit: number
  attractionBonus: number
  attraction45: number
  attraction35: number
  fridayWorkAmount: number
  holidayWorkAmount: number
  missionAmount: number
  miscellaneous: number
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
  gasCardNet: number
  totalIncome: number
  incomeTax: number
  socialInsurance: number
  assistance: number
  clothingDeduction: number
  alimony: number
  childSupport: number
  supplementaryInsuranceVoluntary: number
  supplementaryInsuranceCommitted: number
  totalDeductions: number
  netPay: number
  eidBonus: number
  seniorityBonus: number
  bankAccount: string | null
  monthlyPayroll: {
    id: string
    month: number
    year: number
    workDays: number
    status: string
    importMethod: 'excel' | 'image'
  }
}

interface PersonnelData {
  id: string
  firstName: string
  lastName: string
  nationalCode: string
  mobile: string
  personnelCode: string
  joinDate: string
  isActive: boolean
  contract: { 
    id: string
    name: string
    contractNumber?: string | null
    province?: string | null
    city?: string | null 
  }
  payrollItems: PayrollItemData[]
}

function PayrollCard({ item }: { item: PayrollItemData }) {
  const [expanded, setExpanded] = useState(false)
  const month = monthName(item.monthlyPayroll.month) || `ماه ${item.monthlyPayroll.month}`

  // فیش تصویری مبلغ ثبت‌شده ندارد؛ به‌جای صفرها فقط وضعیت فایل و لینک مشاهده نمایش داده می‌شود
  if (item.monthlyPayroll.importMethod === 'image') {
    return (
      <Card className="shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center size-10 rounded-lg bg-primary/10 shrink-0">
              <KeenIcon icon="calendar" className="text-primary" />
            </div>
            <div className="font-semibold text-base">
              {month} {item.monthlyPayroll.year}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {item.imageUrl ? (
              <Badge variant="info" appearance="light" size="sm">تصویر فیش حقوقی</Badge>
            ) : (
              <Badge variant="warning" appearance="light" size="sm">بارگذاری نشده</Badge>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link href={`/dashboard/payroll-items/${item.id}`}>مشاهده فیش</Link>
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="shadow-none">
      <div
        className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-accent/50 transition-colors"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-10 rounded-lg bg-primary/10 shrink-0">
            <KeenIcon icon="calendar" className="text-primary" />
          </div>
          <div>
            <div className="font-semibold text-base">
              {month} {item.monthlyPayroll.year}
            </div>
            <div className="text-sm text-muted-foreground">
              {item.workDays} روز کاری
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-end">
            <div className="text-xs text-muted-foreground mb-0.5">خالص پرداختی</div>
            <div className="text-lg font-bold text-success" dir="ltr">
              {formatNumber(item.netPay)} ریال
            </div>
          </div>
          <KeenIcon
            icon={expanded ? 'up' : 'down'}
            className="text-muted-foreground"
          />
        </div>
      </div>

      {expanded && (
        <div className="border-t border-border px-5 py-5 space-y-5 bg-accent/20">
          {/* حضور و غیاب */}
          <div>
            <h4 className="text-sm font-semibold mb-3">حضور و غیاب</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {[
                { label: 'روز کار', value: item.workDays },
                { label: 'درصد کارکرد', value: Math.round(item.workDaysPercent * 100) + '%' },
                { label: 'مرخصی', value: item.vacationDays + ' روز' },
                { label: 'اضافه کاری', value: item.overtimeHours + ' ساعت' },
                { label: 'جمعه کاری', value: item.fridayWorkDays + ' روز' },
                { label: 'تعطیل کاری', value: item.holidayWorkDays + ' روز' },
              ].map(row => (
                <div key={row.label} className="rounded-lg bg-card border border-border p-3">
                  <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                  <div className="font-medium text-sm">{row.value}</div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* مزد پایه */}
          <div>
            <h4 className="text-sm font-semibold mb-3">مزد پایه</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                { label: 'مزد شغل', value: item.jobWage },
                { label: 'سنوات', value: item.seniority },
                { label: 'مزد مبنا', value: item.baseWage },
                { label: 'مزد ماهانه', value: item.monthlySalary },
              ].map(row => (
                <div key={row.label} className="rounded-lg bg-card border border-border p-3">
                  <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                  <div className="font-medium text-sm" dir="ltr">{formatNumber(row.value)}</div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* مزایا */}
          <div>
            <h4 className="text-sm font-semibold mb-3">مزایا</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                { label: 'بن کارگری', value: item.workerBenefit },
                { label: 'حق مسکن', value: item.housingBenefit },
                { label: 'حق اولاد', value: item.childrenBenefit },
                { label: 'اضافه کاری', value: item.overtimeAmount },
                { label: 'حق تاهل', value: item.marriageBenefit },
                { label: 'حق جذب', value: item.attractionBonus },
                { label: 'جمعه کاری', value: item.fridayWorkAmount },
                { label: 'تعطیل کاری', value: item.holidayWorkAmount },
              ].map(row => (
                <div key={row.label} className="rounded-lg bg-card border border-border p-3">
                  <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                  <div className="font-medium text-sm" dir="ltr">{formatNumber(row.value)}</div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* کسورات */}
          <div>
            <h4 className="text-sm font-semibold mb-3">کسورات</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                { label: 'مالیات', value: item.incomeTax },
                { label: 'بیمه', value: item.socialInsurance },
                { label: 'کمک', value: item.assistance },
                { label: 'بیمه تکمیلی', value: item.supplementaryInsuranceCommitted + item.supplementaryInsuranceVoluntary },
              ].map(row => (
                <div key={row.label} className="rounded-lg bg-card border border-border p-3">
                  <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                  <div className="font-medium text-sm text-destructive" dir="ltr">{formatNumber(row.value)}</div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* خلاصه */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg bg-primary/10 border border-primary/20 p-4">
              <div className="text-xs text-primary mb-1">جمع درآمد</div>
              <div className="text-xl font-bold text-primary" dir="ltr">{formatNumber(item.totalIncome)}</div>
            </div>
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4">
              <div className="text-xs text-destructive mb-1">جمع کسورات</div>
              <div className="text-xl font-bold text-destructive" dir="ltr">{formatNumber(item.totalDeductions)}</div>
            </div>
            <div className="rounded-lg bg-success/10 border border-success/20 p-4">
              <div className="text-xs text-success mb-1">خالص پرداختی</div>
              <div className="text-xl font-bold text-success" dir="ltr">{formatNumber(item.netPay)}</div>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

export default function LookupPage() {
  const [nationalCode, setNationalCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [personnel, setPersonnel] = useState<PersonnelData | null>(null)

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!nationalCode.trim()) return
    setLoading(true)
    setError('')
    setPersonnel(null)

    try {
      const res = await fetch(`/api/lookup/national-code?nationalCode=${encodeURIComponent(nationalCode)}`)
      const data = await res.json()
      
      if (!res.ok) {
        setError(data.error || 'خطا در دریافت اطلاعات')
        return
      }
      
      setPersonnel(data.data)
    } catch (err) {
      setError('خطا در ارتباط با سرور')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading className="flex-col items-start gap-2">
            <ToolbarTitle>استعلام فیش حقوقی</ToolbarTitle>
            <div className="text-sm text-muted-foreground">
              جستجوی پرسنل با کد ملی و مشاهده سوابق حقوقی
            </div>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:gap-7.5">
          {/* فرم جستجو */}
          <Card className="shadow-none">
            <CardContent className="p-7.5">
              <form onSubmit={handleSearch}>
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2.5">
                    <label className="text-sm font-medium text-foreground">
                      کد ملی پرسنل
                    </label>
                    <div className="flex gap-2.5">
                      <Input
                        type="text"
                        placeholder="کد ملی 10 رقمی را وارد کنید"
                        value={nationalCode}
                        onChange={e => setNationalCode(e.target.value)}
                        maxLength={10}
                        className="flex-1"
                        disabled={loading}
                      />
                      <Button 
                        type="submit" 
                        disabled={loading || !nationalCode.trim()}
                        variant="primary"
                        className="shrink-0"
                      >
                        {loading ? (
                          <>
                            <KeenIcon icon="loading" className="animate-spin" />
                            در حال جستجو
                          </>
                        ) : (
                          <>
                            <KeenIcon icon="magnifier" />
                            جستجو
                          </>
                        )}
                      </Button>
                    </div>
                    {error && (
                      <div className="flex items-center gap-2 text-sm text-destructive">
                        <KeenIcon icon="information-2" />
                        <span>{error}</span>
                      </div>
                    )}
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* نتیجه جستجو */}
          {loading && (
            <Card className="shadow-none">
              <CardContent className="p-7.5">
                <div className="flex items-center gap-4">
                  <Skeleton className="size-16 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-64" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {!loading && personnel && (
            <>
              {/* اطلاعات پرسنل */}
              <Card className="shadow-none">
                <CardHeader className="px-7.5 py-5 border-b border-border">
                  <CardTitle className="text-base font-semibold">اطلاعات پرسنل</CardTitle>
                </CardHeader>
                <CardContent className="p-7.5">
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-muted-foreground">نام و نام خانوادگی</div>
                      <div className="font-semibold">{personnel.firstName} {personnel.lastName}</div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-muted-foreground">کد ملی</div>
                      <div className="font-mono" dir="ltr">{personnel.nationalCode}</div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-muted-foreground">شماره موبایل</div>
                      <div className="font-mono" dir="ltr">{personnel.mobile}</div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-muted-foreground">کد پرسنلی</div>
                      <div>{personnel.personnelCode}</div>
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-2">
                      <div className="text-xs text-muted-foreground">پیمان</div>
                      <div>
                        {personnel.contract.contractNumber && `شماره ${personnel.contract.contractNumber} — `}
                        {personnel.contract.name}
                        {personnel.contract.province && ` — ${personnel.contract.province}`}
                        {personnel.contract.city && ` — ${personnel.contract.city}`}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* لیست حقوق */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-base font-semibold text-foreground">
                    سوابق حقوقی ({personnel.payrollItems.length} ماه)
                  </h3>
                  {personnel.payrollItems.length === 0 && (
                    <Badge variant="warning" appearance="light">هنوز حقوقی ثبت نشده</Badge>
                  )}
                </div>
                {personnel.payrollItems.length === 0 ? (
                  <Card className="shadow-none">
                    <CardContent className="p-10 text-center text-muted-foreground">
                      <KeenIcon icon="information-2" className="text-4xl mx-auto mb-3 opacity-40" />
                      <p className="text-sm">هیچ رکورد حقوقی برای این پرسنل یافت نشد.</p>
                      <p className="text-xs mt-1">ابتدا فایل Excel را import کنید.</p>
                    </CardContent>
                  </Card>
                ) : (
                  personnel.payrollItems.map(item => (
                    <PayrollCard key={item.id} item={item} />
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </Container>
    </>
  )
}
