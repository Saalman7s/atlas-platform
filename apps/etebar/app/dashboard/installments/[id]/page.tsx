'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, CheckCircle, AlertCircle, Clock, DollarSign, History } from 'lucide-react'
import { useInstallment, useUpdateInstallmentStatus } from '@/hooks/use-installments'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Card, CardContent, CardHeader } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { InstallmentStatusBadge } from '../_components/installment-status-badge'
import { formatNumber } from '@/lib/utils/format'
import { Skeleton } from '@atlas/ui'
import { getCurrentMonthPayment, getInstallmentMonthName } from '@/lib/utils/purchase-calc'
import { calculateCurrentMonthNumber, canPayInstallmentMonth } from '@/lib/utils/purchase-calc'
import { useState } from 'react'
import { toJalaliDateTime } from '@atlas/persian-date'
import { JalaliDatePicker } from '@atlas/ui'

interface PaymentHistoryEntry {
  month: number
  expectedAmount: number
  paidAmount: number
  difference: number
  date: string
}

export default function InstallmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { data, isLoading } = useInstallment(id)
  const updateStatus = useUpdateInstallmentStatus()
  const item = data?.data
  const [paymentAmount, setPaymentAmount] = useState<string>('')
  const [paymentDate, setPaymentDate] = useState<string>('')

  // محاسبه ماه جاری واقعی بر اساس تاریخ فاکتور
  const actualCurrentMonth = item ? calculateCurrentMonthNumber(new Date(item.invoiceDate), item.installmentCount) : 0
  const canPay = item ? canPayInstallmentMonth(new Date(item.invoiceDate), item.currentMonth) : false

  // محاسبه مبلغ قابل پرداخت این ماه
  const basePayment = item ? getCurrentMonthPayment(Number(item.installmentValue), Number(item.monthAmount), item.currentMonth) : 0
  const carryOver = item ? Number(item.carryOverAmount) : 0
  const currentPayment = basePayment + carryOver
  const isFirstMonth = item?.currentMonth === 1
  const paymentHistory = item?.paymentHistory as PaymentHistoryEntry[] | null

  async function handlePay() {
    const amount = paymentAmount ? Number(paymentAmount) : currentPayment
    if (amount <= 0) {
      alert('مبلغ پرداختی باید بیشتر از صفر باشد')
      return
    }

    await updateStatus.mutateAsync({
      id,
      paidAmount: amount,
      paymentDate: paymentDate || undefined,
    })
    setPaymentAmount('')
    setPaymentDate('')
    router.refresh()
  }

  async function handlePayAll() {
    await updateStatus.mutateAsync({
      id,
      payAll: true,
      paymentDate: paymentDate || undefined,
    })
    setPaymentAmount('')
    setPaymentDate('')
    router.refresh()
  }

  // مجموع مبلغ مورد انتظار همه‌ی ماه‌های باقیمانده (برای «پرداخت یکجا»)
  let remainingTotal = 0
  if (item) {
    let carry = Number(item.carryOverAmount)
    for (let m = item.currentMonth; m <= item.installmentCount; m++) {
      remainingTotal += getCurrentMonthPayment(Number(item.installmentValue), Number(item.monthAmount), m) + carry
      carry = 0
    }
  }
  const hasMultipleRemainingMonths = item ? item.installmentCount - item.currentMonth > 0 : false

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
    { label: 'قسط ماهیانه استاندارد', value: formatNumber(Number(item.installmentValue)) + ' ریال' },
    ...(isFirstMonth && Number(item.monthAmount) > 0 ? [
      { label: 'مبلغ اضافی ماه اول', value: formatNumber(Number(item.monthAmount)) + ' ریال' }
    ] : []),
    { label: 'ماه جاری', value: `${getInstallmentMonthName(item.invoiceDate, actualCurrentMonth)} (${actualCurrentMonth} از ${item.installmentCount})` },
    { label: 'مبلغ پرداخت‌شده', value: formatNumber(Number(item.paidAmount)) + ' ریال' },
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

            {/* پیام تکمیل قسط */}
            {item.status === 'PAID' && item.currentMonth > item.installmentCount && (
              <Card className="mt-5 border-success">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 text-success">
                    <CheckCircle className="h-6 w-6" />
                    <div>
                      <div className="font-semibold">قسط با موفقیت تکمیل شد</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        تمام {item.installmentCount} قسط پرداخت شده است.
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* پرداخت قسط */}
            {item.status !== 'PAID' && item.status !== 'CANCELLED' && item.currentMonth <= item.installmentCount && (
              <Card className="mt-5">
                <CardHeader className="px-6 py-4 border-b border-border flex items-center gap-2">
                  {canPay ? <DollarSign className="h-5 w-5 text-primary" /> : <Clock className="h-5 w-5 text-muted-foreground" />}
                  <span className="font-semibold">
                    {canPay ? `پرداخت قسط ${getInstallmentMonthName(item.invoiceDate, item.currentMonth)}` : 'در انتظار پرداخت'}
                  </span>
                </CardHeader>
                <CardContent className="p-6">
                  {canPay ? (
                    <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md mb-4">
                      <p>شما می‌توانید پرداخت‌های ماه‌های گذشته را ثبت کنید. ماه جاری تا پایان ماه قابل ثبت نیست.</p>
                    </div>
                  ) : (
                    <div className="text-sm text-center text-muted-foreground bg-muted/50 p-4 rounded-md mb-4">
                      <p>ثبت پرداخت قسط {getInstallmentMonthName(item.invoiceDate, item.currentMonth)} پس از پایان این ماه امکان‌پذیر خواهد بود؛ در صورت تمایل می‌توانید مانده‌ی اقساط را زودتر و یکجا تسویه کنید.</p>
                    </div>
                  )}
                  <div className="space-y-4">
                    {canPay && (
                      <>
                        <div className="rounded-lg bg-primary/5 p-4 border border-primary/20">
                          <div className="text-sm text-muted-foreground mb-1">مبلغ قابل پرداخت این ماه</div>
                          <div className="text-2xl font-bold text-primary">{formatNumber(currentPayment)} ریال</div>
                          {carryOver !== 0 && (
                            <div className="text-xs text-muted-foreground mt-2">
                              {carryOver > 0 ? (
                                <span className="text-warning">شامل {formatNumber(carryOver)} ریال مانده ماه قبل</span>
                              ) : (
                                <span className="text-success">با کسر {formatNumber(Math.abs(carryOver))} ریال اضافه پرداخت قبلی</span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="paymentAmount">مبلغ پرداختی (ریال)</Label>
                          <Input
                            id="paymentAmount"
                            type="number"
                            placeholder={`مثال: ${currentPayment}`}
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                            className="text-start"
                          />
                          <p className="text-xs text-muted-foreground">
                            می‌توانید مبلغ دلخواه وارد کنید. در صورت خالی بودن، مبلغ پیشنهادی ثبت می‌شود.
                          </p>
                        </div>
                      </>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="paymentDate">تاریخ پرداخت</Label>
                      <JalaliDatePicker
                        value={paymentDate}
                        onChange={(v) => setPaymentDate(v)}
                        placeholder="در صورت خالی بودن، تاریخ امروز ثبت می‌شود"
                      />
                    </div>

                    {canPay && (
                      <Button onClick={handlePay} disabled={updateStatus.isPending} className="w-full">
                        <CheckCircle className="h-4 w-4 me-2" />
                        {updateStatus.isPending ? 'در حال ثبت...' : 'ثبت پرداخت این ماه'}
                      </Button>
                    )}

                    {hasMultipleRemainingMonths && (
                      <Button
                        onClick={handlePayAll}
                        disabled={updateStatus.isPending}
                        variant="outline"
                        className="w-full"
                      >
                        <CheckCircle className="h-4 w-4 me-2" />
                        {updateStatus.isPending
                          ? 'در حال ثبت...'
                          : `پرداخت کامل مانده‌ی اقساط یکجا (${formatNumber(remainingTotal)} ریال)`}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* تاریخچه پرداخت‌ها */}
            {paymentHistory && paymentHistory.length > 0 && (
              <Card className="mt-5">
                <CardHeader className="px-6 py-4 border-b border-border flex items-center gap-2">
                  <History className="h-5 w-5 text-muted-foreground" />
                  <span className="font-semibold">تاریخچه پرداخت‌ها</span>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="px-4 py-3 text-start text-xs font-medium text-muted-foreground">ماه</th>
                          <th className="px-4 py-3 text-start text-xs font-medium text-muted-foreground">مبلغ مورد انتظار</th>
                          <th className="px-4 py-3 text-start text-xs font-medium text-muted-foreground">مبلغ پرداختی</th>
                          <th className="px-4 py-3 text-start text-xs font-medium text-muted-foreground">اختلاف</th>
                          <th className="px-4 py-3 text-start text-xs font-medium text-muted-foreground">تاریخ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {paymentHistory.map((entry, idx) => (
                          <tr key={idx} className="hover:bg-muted/30">
                            <td className="px-4 py-3 text-sm">{getInstallmentMonthName(item.invoiceDate, entry.month)}</td>
                            <td className="px-4 py-3 text-sm">{formatNumber(entry.expectedAmount)} ریال</td>
                            <td className="px-4 py-3 text-sm font-medium">{formatNumber(entry.paidAmount)} ریال</td>
                            <td className="px-4 py-3 text-sm">
                              {entry.difference === 0 ? (
                                <span className="text-muted-foreground">-</span>
                              ) : entry.difference > 0 ? (
                                <span className="text-warning">کمبود {formatNumber(entry.difference)} ریال</span>
                              ) : (
                                <span className="text-success">اضافه {formatNumber(Math.abs(entry.difference))} ریال</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">{toJalaliDateTime(entry.date)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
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
                      {item.personnel.pxdCode && (
                        <div className="text-xs text-muted-foreground mt-0.5">کد PXD: {item.personnel.pxdCode}</div>
                      )}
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
