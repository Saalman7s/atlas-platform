// Source: Custom payslip print view based on Excel "فیش حقوقی" sheet
'use client'

import { use, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keen-icon'
import Link from 'next/link'

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

interface PayrollItemDetail {
  id: string
  imageUrl?: string | null
  personnel: {
    firstName: string
    lastName: string
    personnelCode: string
  }
  workDays: number
  monthlySalary: number
  workerBenefit: number
  housingBenefit: number
  childrenCount: number
  childrenBenefit: number
  overtimeHours: number
  overtimeAmount: number
  marriageBenefit: number
  attractionBonus: number
  missionAmount: number
  totalIncome: number
  incomeTax: number
  socialInsurance: number
  assistance: number
  supplementaryInsuranceCommitted: number
  supplementaryInsuranceVoluntary: number
  totalDeductions: number
  netPay: number
  eidBonus: number
  seniorityBonus: number
  bankAccount: string
  foodSupplement: number
  foodAllowance: number
  sportsAllowance: number
  transportAllowance: number
  bonCardTotal: number
  gasCardGrandTotal: number
  gasCardTax: number
  gasCardNet: number
  fridayWorkDays: number
  holidayWorkDays: number
  baseWage: number
  monthlyPayroll: {
    month: number
    year: number
    contract: {
      name: string
      contractNumber: string
      province: string
    }
  }
}

export default function PayslipPrintPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)

  const { data, isLoading } = useQuery<{ data: PayrollItemDetail }>({
    queryKey: ['payroll-item', id],
    queryFn: () => fetch(`/api/payroll-items/${id}`).then((r) => r.json()),
  })

  const item = data?.data

  useEffect(() => {
    if (item && !isLoading) {
      window.print()
    }
  }, [item, isLoading])

  if (isLoading) {
    return (
      <div className="min-h-screen p-8">
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (!item) {
    return (
      <div className="min-h-screen p-8 text-center">
        <p>فیش حقوقی یافت نشد</p>
      </div>
    )
  }

  const formatNumber = (num: number | undefined | null) => {
    if (num === undefined || num === null) return '0'
    return num.toLocaleString('fa-IR')
  }

  const fullName = `${item.personnel.firstName} ${item.personnel.lastName}`
  const monthName = monthNames[item.monthlyPayroll.month - 1]
  const contractTitle = item.monthlyPayroll.contract.contractNumber
    ? `فیش حقوقی پیمان ${item.monthlyPayroll.contract.contractNumber}`
    : item.monthlyPayroll.contract.name

  const handlePrint = () => {
    window.print()
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          header, footer, nav, aside, .sidebar, [role="banner"], [role="navigation"] {
            display: none !important;
          }
          body > div:first-child > div:first-child {
            margin: 0 !important;
            padding: 0 !important;
          }
          @page {
            size: A4;
            margin: 10mm;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>

      <div className="min-h-screen bg-gray-50 p-4 print:p-0 print:bg-white">
        {/* Print Button - Hidden on print */}
        <div className="no-print mb-4 flex justify-between">
          <Button variant="outline" asChild>
            <Link href={`/dashboard/payroll-items/${id}`}>
              <KeenIcon icon="arrow-right" className="me-2" />
              بازگشت
            </Link>
          </Button>
          <Button variant="primary" onClick={handlePrint}>
            <KeenIcon icon="printer" className="me-2" />
            چاپ فیش حقوقی
          </Button>
        </div>

        {/* Payslip Content */}
        {item.imageUrl ? (
          /* Image-based payslip */
          <div className="mx-auto max-w-4xl bg-white p-8 shadow-lg print:p-4 print:shadow-none">
            {/* Header */}
            <div className="mb-4 border-b-2 border-gray-900 pb-2 text-center" dir="rtl">
              <h1 className="text-base font-bold">
                شرکت صنعت ساختمان پارس هونام ({contractTitle})
              </h1>
            </div>

            {/* Personal Info Row 1 */}
            <div className="mb-2 grid grid-cols-12 gap-2 border-b border-gray-400 pb-2 text-sm" dir="rtl">
              <div className="col-span-4 flex gap-1">
                <span className="font-semibold">نام و نام خانوادگی:</span>
                <span>{fullName}</span>
              </div>
              <div className="col-span-4 text-center font-semibold">
                فیش حقوقی {monthName} {item.monthlyPayroll.year}
              </div>
              <div className="col-span-4 flex justify-end gap-1">
                <span>{item.personnel.personnelCode}</span>
                <span className="font-semibold">:کد پرسنلی</span>
              </div>
            </div>

            {/* Personal Info Row 2 */}
            <div className="mb-4 grid grid-cols-12 gap-2 border-b border-gray-400 pb-2 text-sm" dir="rtl">
              <div className="col-span-4 flex gap-1">
                <span className="font-semibold">تعداد روز کار:</span>
                <span>{item.workDays}</span>
              </div>
              <div className="col-span-8 flex justify-end gap-1">
                <span>{item.bankAccount || 'ثبت نشده'}</span>
                <span className="font-semibold">:شماره حساب</span>
              </div>
            </div>

            <div className="flex justify-center">
              <img
                src={item.imageUrl}
                alt="فیش حقوقی"
                className="max-w-full h-auto border border-gray-300"
              />
            </div>
          </div>
        ) : (
          /* Table-based payslip */
        <div className="mx-auto max-w-4xl bg-white p-8 shadow-lg print:p-4 print:shadow-none" dir="rtl">
          {/* Header */}
          <div className="mb-4 border-b-2 border-gray-900 pb-2 text-center">
            <h1 className="text-base font-bold">
              شرکت صنعت ساختمان پارس هونام ({contractTitle})
            </h1>
          </div>

          {/* Personal Info Row 1 */}
          <div className="mb-2 grid grid-cols-12 gap-2 border-b border-gray-400 pb-2 text-sm">
            <div className="col-span-4 flex gap-1">
              <span className="font-semibold">نام و نام خانوادگی:</span>
              <span>{fullName}</span>
            </div>
            <div className="col-span-4 text-center font-semibold">
              {monthName} ماه / سال {item.monthlyPayroll.year}
            </div>
            <div className="col-span-4 text-start text-xs">
              <span className="font-semibold">محل خدمت:</span> نیروی {item.monthlyPayroll.contract.name} استان {item.monthlyPayroll.contract.province}
            </div>
          </div>

          {/* Personal Info Row 2 */}
          <div className="mb-4 grid grid-cols-12 gap-2 border-b border-gray-400 pb-2 text-sm">
            <div className="col-span-3 flex gap-1">
              <span className="font-semibold">کد پرسنلی:</span>
              <span>{item.personnel.personnelCode}</span>
            </div>
            <div className="col-span-5 flex gap-1 text-xs">
              <span className="font-semibold">شماره حساب:</span>
              <span>{item.bankAccount}</span>
            </div>
            <div className="col-span-4 flex gap-1 text-start">
              <span className="font-semibold">کارکرد بیمه:</span>
              <span>{item.workDays}</span>
            </div>
          </div>

          {/* Table Header */}
          <div className="mb-1 grid grid-cols-[18%_15%_18%_15%_18%_15%] gap-1 border-b-2 border-gray-900 bg-gray-200 p-2 text-sm font-bold">
            <div>حقوق و مزایا</div>
            <div className="text-center">مبلغ به ریال</div>
            <div>کسورات</div>
            <div className="text-center">مبلغ به ریال</div>
            <div>پرداختی</div>
            <div className="text-center">مبلغ به ریال</div>
          </div>

          {/* Income & Deductions Table */}
          <table className="w-full table-fixed border-collapse text-xs" dir="rtl">
            <colgroup>
              <col className="w-[18%]" />
              <col className="w-[15%]" />
              <col className="w-[18%]" />
              <col className="w-[15%]" />
              <col className="w-[18%]" />
              <col className="w-[15%]" />
            </colgroup>
            <tbody>
            {/* Row 1 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">دستمزد ماهیانه</td>
              <td className="py-1.5 text-center">{formatNumber(item.monthlySalary)}</td>
              <td className="py-1.5 pe-2">بیمه</td>
              <td className="py-1.5 text-center">{formatNumber(item.socialInsurance)}</td>
              <td className="py-1.5 pe-2 text-xs">
                <span className="font-semibold">جمع حقوق:</span>
              </td>
              <td className="py-1.5 text-center text-xs">{formatNumber(item.totalIncome)}</td>
            </tr>

            {/* Row 2 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">کمک هزینه اقلام مصرفی</td>
              <td className="py-1.5 text-center">{formatNumber(item.workerBenefit)}</td>
              <td className="py-1.5 pe-2">مالیات حقوق</td>
              <td className="py-1.5 text-center">{formatNumber(item.incomeTax)}</td>
              <td className="py-1.5 pe-2 text-xs">
                <span className="font-semibold">جمع کسورات:</span>
              </td>
              <td className="py-1.5 text-center text-xs">{formatNumber(item.totalDeductions)}</td>
            </tr>

            {/* Row 3 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">حق مسکن</td>
              <td className="py-1.5 text-center">{formatNumber(item.housingBenefit)}</td>
              <td className="py-1.5 pe-2">مساعده</td>
              <td className="py-1.5 text-center">{formatNumber(item.assistance)}</td>
              <td className="py-1.5 pe-2 text-xs">
                <span className="font-semibold">خالص پرداختی:</span>
              </td>
              <td className="py-1.5 text-center text-xs">{formatNumber(item.netPay)}</td>
            </tr>

            {/* Row 4 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">حق اولاد</td>
              <td className="py-1.5 text-center">{formatNumber(item.childrenBenefit)}</td>
              <td className="py-1.5 pe-2">بیمه تکمیلی</td>
              <td className="py-1.5 text-center">{formatNumber(item.supplementaryInsuranceCommitted)}</td>
              <td className="py-1.5 pe-2 text-xs">
                <span className="font-semibold">جمع مزایا:</span>
              </td>
              <td className="py-1.5 text-center text-xs">{formatNumber(item.gasCardGrandTotal)}</td>
            </tr>

            {/* Row 5 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">اضافه کاری</td>
              <td className="py-1.5 text-center">{formatNumber(item.overtimeAmount)}</td>
              <td className="py-1.5 pe-2">بیمه تکمیلی غیرتعهدی</td>
              <td className="py-1.5 text-center">{formatNumber(item.supplementaryInsuranceVoluntary)}</td>
              <td className="py-1.5 pe-2 text-xs">
                <span className="font-semibold">جمع کسورات:</span>
              </td>
              <td className="py-1.5 text-center text-xs">{formatNumber(item.gasCardTax)}</td>
            </tr>

            {/* Row 6 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">حق تاهل</td>
              <td className="py-1.5 text-center">{formatNumber(item.marriageBenefit)}</td>
              <td className="py-1.5 pe-2">متفرقه</td>
              <td className="py-1.5 text-center">0</td>
              <td className="py-1.5 pe-2 text-xs">
                <span className="font-semibold">خالص پرداختی مزایا:</span>
              </td>
              <td className="py-1.5 text-center text-xs">{formatNumber(item.gasCardNet)}</td>
            </tr>

            {/* Row 7 - Start of توضیحات merged section */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">فوق العاده جذب</td>
              <td className="py-1.5 text-center">{formatNumber(item.attractionBonus)}</td>
              <td className="py-1.5 pe-2">مالیات مزایا</td>
              <td className="py-1.5 text-center">{formatNumber(item.gasCardTax)}</td>
              <td colSpan={2} rowSpan={9} className="border-e border-s border-t border-gray-300 p-2 align-top">
                <div className="font-semibold mb-2">توضیحات:</div>
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    <tr>
                      <td className="py-0.5 pe-2">اضافه کار:</td>
                      <td className="py-0.5 text-center">{item.overtimeHours}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 pe-2">تعداد اولاد:</td>
                      <td className="py-0.5 text-center">{item.childrenCount}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 pe-2">تعطیل کاری:</td>
                      <td className="py-0.5 text-center">{item.holidayWorkDays}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 pe-2">جمعه کاری:</td>
                      <td className="py-0.5 text-center">{item.fridayWorkDays}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 pe-2">عیدی و پاداش:</td>
                      <td className="py-0.5 text-center">{formatNumber(item.eidBonus)}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 pe-2">سنوات:</td>
                      <td className="py-0.5 text-center">{formatNumber(item.seniorityBonus)}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 pe-2">مشمول بیمه:</td>
                      <td className="py-0.5 text-center">{formatNumber(item.baseWage)}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="mt-2 border-t border-gray-300 pt-2 text-[10px] leading-relaxed">
                  لازم به ذکر است عیدی و پاداش و سنوات تنها جهت نمایش در فیش حقوقی درج شده است و در انتهای سال عیناً مبلغ نمایش داده شده پرداخت می گردد.
                </div>
              </td>
            </tr>

            {/* Row 8 - Start of شرکت merged section */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">ماموریت</td>
              <td className="py-1.5 text-center">{formatNumber(item.missionAmount)}</td>
              <td colSpan={2} className="border-e border-s border-t border-gray-300 p-2 align-top text-[10px] leading-relaxed" rowSpan={7}>
                <div className="font-semibold mb-1">شرکت صنعت ساختمان پارس هونام:</div>
                <div className="mb-2">
                  اینجانب <span className="font-semibold">{fullName}</span> به اطلاع می رساند: بعد از بررسی فیش حقوقی ماه فوق، هیچگونه اعتراضی به محاسبات آن نداشته و مبالغ آن مورد تایید بنده میباشد.
                </div>
                <div className="mb-2">
                  لازم به ذکر است حق هر گونه اعتراض در آینده را از خود سلب می دارم.
                </div>
                <div className="mt-4">
                  <div className="font-semibold">تاریخ:</div>
                  <div className="mt-6 font-semibold">امضاء:</div>
                </div>
              </td>
            </tr>

            {/* Row 9 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2 font-semibold">جمع حقوق:</td>
              <td className="py-1.5 text-center font-semibold">{formatNumber(item.totalIncome)}</td>
            </tr>

            {/* Row 10 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">هزینه ایاب و ذهاب</td>
              <td className="py-1.5 text-center">{formatNumber(item.transportAllowance)}</td>
            </tr>

            {/* Row 11 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">هزینه متمم غذا</td>
              <td className="py-1.5 text-center">{formatNumber(item.foodSupplement)}</td>
            </tr>

            {/* Row 12 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">هزینه ورزش</td>
              <td className="py-1.5 text-center">{formatNumber(item.sportsAllowance)}</td>
            </tr>

            {/* Row 13 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">هزینه غذا</td>
              <td className="py-1.5 text-center">{formatNumber(item.foodAllowance)}</td>
            </tr>

            {/* Row 14 */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2">بن کارت</td>
              <td className="py-1.5 text-center">{formatNumber(item.bonCardTotal)}</td>
            </tr>

            {/* Row 16 - جمع کسورات(حقوق) */}
            <tr className="border-b border-gray-300">
              <td className="py-1.5 pe-2"></td>
              <td className="py-1.5 text-center"></td>
              <td className="py-2 pe-2 font-semibold">جمع کسورات(حقوق)</td>
              <td className="py-2 text-center font-semibold">{formatNumber(item.totalDeductions)}</td>
            </tr>

            {/* Row 17 - Summary */}
            <tr className="border-b-2 border-gray-900 bg-gray-100">
              <td className="py-2 pe-2 font-semibold">جمع مزایا</td>
              <td className="py-2 text-center font-semibold">{formatNumber(item.gasCardGrandTotal)}</td>
              <td className="py-2 pe-2 font-semibold">جمع کسورات (مزایا)</td>
              <td className="py-2 text-center font-semibold">{formatNumber(item.gasCardTax)}</td>
              <td colSpan={2}></td>
            </tr>
            </tbody>
          </table>
        </div>
        )}
      </div>
    </>
  )
}
