// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/page.tsx
'use client'

import { useState } from 'react'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { KeenIcon } from '@/components/ui/keen-icon'
import { Skeleton } from '@/components/ui/skeleton'

const MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

function formatNumber(n: number) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n))
}

interface PayrollItemData {
  id: string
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
  contract: { id: string; name: string; contractNumber?: string | null; province?: string | null; city?: string | null }
  payrollItems: PayrollItemData[]
}

function PayrollCard({ item }: { item: PayrollItemData }) {
  const [expanded, setExpanded] = useState(false)
  const month = MONTH_NAMES[item.monthlyPayroll.month - 1] ?? `ماه ${item.monthlyPayroll.month}`

  return (
    <Card className="overflow-hidden">
      <div
        className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-muted/40 transition-colors"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-10 rounded-lg bg-primary/10">
            <KeenIcon icon="calendar" className="size-5 text-primary" />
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
            className="size-4 text-muted-foreground"
          />
        </div>
      </div>

      {expanded && (
        <div className="border-t border-border px-5 py-4 space-y-5">
          {/* حضور و غیاب */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-3">حضور و غیاب</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {[
                { label: 'روز کار', value: item.workDays },
                { label: 'درصد کارکرد', value: Math.round(item.workDaysPercent * 100) + '%' },
                { label: 'مرخصی', value: item.vacationDays + ' روز' },
                { label: 'اضافه کاری', value: item.overtimeHours + ' ساعت' },
                { label: 'جمعه کاری', value: item.fridayWorkDays + ' روز' },
                { label: 'تعطیل کاری', value: item.holidayWorkDays + ' روز' },
                { label: 'ماموریت', value: item.missionDays + ' روز' },
              ].map(row => (
                <div key={row.label} className="rounded-lg bg-muted/40 p-3">
                  <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                  <div className="font-medium text-sm">{row.value}</div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* مزد پایه */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-3">مزد پایه</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                { label: 'مزد شغل', value: item.jobWage },
                { label: 'سنوات', value: item.seniority },
                { label: 'مزد مبنا', value: item.baseWage },
                { label: 'مزد ماهانه', value: item.monthlySalary },
              ].map(row => (
                <div key={row.label} className="rounded-lg bg-muted/40 p-3">
                  <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                  <div className="font-medium text-sm" dir="ltr">{formatNumber(row.value)}</div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* مزایا */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-3">مزایا</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                { label: 'بن کارگری', value: item.workerBenefit },
                { label: 'حق مسکن', value: item.housingBenefit },
                { label: 'تعداد اولاد', value: item.childrenCount },
                { label: 'حق اولاد', value: item.childrenBenefit },
                { label: 'اضافه کاری', value: item.overtimeAmount },
                { label: 'حق تأهل', value: item.marriageBenefit },
                { label: 'فوق العاده جذب', value: item.attractionBonus },
                { label: 'حق جذب ۴۵٪', value: item.attraction45 },
                { label: 'حق جذب ۳۵٪', value: item.attraction35 },
                { label: 'جمعه کاری', value: item.fridayWorkAmount },
                { label: 'تعطیل کاری', value: item.holidayWorkAmount },
                { label: 'ماموریت', value: item.missionAmount },
                { label: 'متفرقه', value: item.miscellaneous },
                { label: 'عیدی و پاداش', value: item.eidBonus },
                { label: 'پاداش سنوات', value: item.seniorityBonus },
              ].filter(r => r.value !== 0).map(row => (
                <div key={row.label} className="rounded-lg bg-muted/40 p-3">
                  <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                  <div className="font-medium text-sm" dir="ltr">{formatNumber(row.value)}</div>
                </div>
              ))}
            </div>
          </div>

          {item.gasCardGrandTotal > 0 && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground mb-3">بن کارت و گاز کارت</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'متمم غذا', value: item.foodSupplement },
                    { label: 'کمک هزینه غذا', value: item.foodAllowance },
                    { label: 'سرانه ورزش', value: item.sportsAllowance },
                    { label: 'ایاب و ذهاب', value: item.transportAllowance },
                    { label: 'بازگشایی مدارس', value: item.schoolAllowance },
                    { label: 'مهد کودک', value: item.kindergartenAllowance },
                    { label: 'فرزندآوری', value: item.birthBonus },
                    { label: 'اعیاد شعبانیه', value: item.religiousBonus },
                    { label: 'گاز کارت', value: item.gasCardTotal },
                    { label: 'بن کارت', value: item.bonCardTotal },
                    { label: 'شورای فرهنگی', value: item.culturalBonus },
                    { label: 'جمع کل', value: item.gasCardGrandTotal },
                    { label: 'مالیات', value: item.gasCardTax },
                    { label: 'پرداختی خالص', value: item.gasCardNet },
                  ].filter(r => r.value !== 0).map(row => (
                    <div key={row.label} className="rounded-lg bg-muted/40 p-3">
                      <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                      <div className="font-medium text-sm" dir="ltr">{formatNumber(row.value)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <Separator />

          {/* کسورات */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-3">کسورات</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {[
                { label: 'مالیات', value: item.incomeTax },
                { label: 'بیمه تامین اجتماعی', value: item.socialInsurance },
                { label: 'مساعده', value: item.assistance },
                { label: 'کسورات البسه', value: item.clothingDeduction },
                { label: 'مهریه', value: item.alimony },
                { label: 'نفقه', value: item.childSupport },
                { label: 'بیمه تکمیلی غیرتعهدی', value: item.supplementaryInsuranceVoluntary },
                { label: 'بیمه تکمیلی تعهدی', value: item.supplementaryInsuranceCommitted },
              ].filter(r => r.value !== 0).map(row => (
                <div key={row.label} className="rounded-lg bg-destructive/5 p-3">
                  <div className="text-xs text-muted-foreground mb-1">{row.label}</div>
                  <div className="font-medium text-sm text-destructive" dir="ltr">{formatNumber(row.value)}</div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* خلاصه */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 text-center">
              <div className="text-xs text-muted-foreground mb-1">جمع کل دریافتی</div>
              <div className="text-xl font-bold text-primary" dir="ltr">{formatNumber(item.totalIncome)} ﷼</div>
            </div>
            <div className="rounded-xl bg-destructive/5 border border-destructive/20 p-4 text-center">
              <div className="text-xs text-muted-foreground mb-1">جمع کسورات</div>
              <div className="text-xl font-bold text-destructive" dir="ltr">
                {formatNumber(
                  item.incomeTax + item.socialInsurance + item.assistance +
                  item.clothingDeduction + item.alimony + item.childSupport +
                  item.supplementaryInsuranceVoluntary + item.supplementaryInsuranceCommitted
                )} ﷼
              </div>
            </div>
            <div className="rounded-xl bg-success/5 border border-success/20 p-4 text-center">
              <div className="text-xs text-muted-foreground mb-1">خالص پرداختی</div>
              <div className="text-xl font-bold text-success" dir="ltr">{formatNumber(item.netPay)} ﷼</div>
            </div>
          </div>

          {item.bankAccount && (
            <div className="rounded-lg bg-muted/40 p-3 flex items-center gap-2">
              <KeenIcon icon="bank" className="size-4 text-muted-foreground shrink-0" />
              <span className="text-xs text-muted-foreground">شماره حساب:</span>
              <span className="font-mono text-sm" dir="ltr">{item.bankAccount}</span>
            </div>
          )}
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

    const res = await fetch(`/api/lookup/national-code?nationalCode=${nationalCode.trim()}`)
    const data = await res.json()

    if (!res.ok) {
      setError(data.error || 'خطا در جستجو')
    } else {
      setPersonnel(data.data)
    }
    setLoading(false)
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>جستجو با کد ملی</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              مشاهده اطلاعات حقوقی پرسنل با وارد کردن کد ملی
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="flex flex-col gap-5 lg:gap-7.5 max-w-4xl mx-auto">

          {/* جعبه جستجو */}
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleSearch} className="flex gap-3">
                <div className="relative flex-1">
                  <KeenIcon
                    icon="magnifier"
                    className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                  />
                  <Input
                    type="text"
                    placeholder="کد ملی ۱۰ رقمی را وارد کنید"
                    value={nationalCode}
                    onChange={e => setNationalCode(e.target.value)}
                    className="ps-10"
                    dir="ltr"
                    maxLength={10}
                    disabled={loading}
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading || nationalCode.trim().length === 0}
                >
                  {loading ? (
                    <><KeenIcon icon="loading" className="size-4 me-2 animate-spin" />جستجو...</>
                  ) : (
                    <><KeenIcon icon="magnifier" className="size-4 me-2" />جستجو</>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* خطا */}
          {error && (
            <Card className="border-destructive/30 bg-destructive/5">
              <CardContent className="pt-5 flex items-center gap-3">
                <KeenIcon icon="cross-circle" className="size-5 text-destructive shrink-0" />
                <p className="text-sm text-destructive">{error}</p>
              </CardContent>
            </Card>
          )}

          {/* نتیجه */}
          {personnel && (
            <>
              {/* کارت اطلاعات پرسنل */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <KeenIcon icon="profile-circle" className="size-5 text-primary" />
                    اطلاعات پرسنل
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">نام و نام خانوادگی</div>
                      <div className="font-semibold">{personnel.firstName} {personnel.lastName}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">کد ملی</div>
                      <div className="font-mono" dir="ltr">{personnel.nationalCode}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">کد پرسنلی</div>
                      <div className="font-mono" dir="ltr">{personnel.personnelCode}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">پیمان</div>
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
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-muted-foreground">
                    سوابق حقوقی ({personnel.payrollItems.length} ماه)
                  </h3>
                  {personnel.payrollItems.length === 0 && (
                    <Badge variant="warning">هنوز حقوقی ثبت نشده</Badge>
                  )}
                </div>
                {personnel.payrollItems.length === 0 ? (
                  <Card>
                    <CardContent className="pt-8 pb-8 text-center text-muted-foreground">
                      <KeenIcon icon="information-2" className="size-8 mx-auto mb-3 opacity-40" />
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
