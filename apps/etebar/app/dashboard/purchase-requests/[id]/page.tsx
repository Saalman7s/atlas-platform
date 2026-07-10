'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx
import { use, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'
import {
  usePurchaseRequest,
  useSetPurchaseTerms,
  usePersonnelConfirmPurchase,
  useCompletePurchase,
  useRejectPurchaseRequest,
} from '@/hooks/use-purchase-requests'
import {
  purchaseRequestStatusLabels,
  purchaseRequestStatusVariants,
  PURCHASE_REQUEST_NEXT_ACTION,
} from '@/lib/constants/credit'
import { calculatePurchaseTerms, formatServiceFeeRate } from '@/lib/utils/purchase-calc'
import { getCurrentBillingPeriod } from '@/lib/utils/billing-period'
import { formatCurrency } from '@/lib/utils'
import { useNumberInput } from '@/hooks/use-number-input'
import { PersonnelCreditBanner } from '../_components/personnel-credit-banner'
import { IntroductionIssueCard } from '../_components/introduction-issue-card'
import { IntroductionCard } from '../_components/introduction-card'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { FileUpload } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/ui'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@atlas/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@atlas/ui'
import { Skeleton } from '@atlas/ui'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']
const SUPPLIER_ROLES = ['SUPPLIER']

function WorkflowStep({ step, label, done, active }: { step: number; label: string; done: boolean; active: boolean }) {
  return (
    <div className={`flex items-center gap-2 text-sm ${active ? 'font-medium text-primary' : done ? 'text-muted-foreground line-through' : 'text-muted-foreground'}`}>
      <div className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        done ? 'bg-success/20 text-success' : active ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
      }`}>
        {done ? <KeenIcon icon="check" className="size-3" /> : step}
      </div>
      {label}
    </div>
  )
}

const DEFAULT_SERVICE_FEE_RATE = 0.02

function AmountInput({ label, required, input, error }: {
  label: string
  required?: boolean
  input: ReturnType<typeof useNumberInput>
  error?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}{required && <span className="text-destructive me-1"> *</span>}</Label>
      <Input
        type="text"
        inputMode="numeric"
        dir="ltr"
        className="text-left"
        placeholder="۰"
        value={input.display}
        onChange={(e) => input.onChange(e.target.value)}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

function SetTermsDialog({
  id,
  open,
  onClose,
  personnelId,
  initialMonthlyLimit,
  initialAvailableCredit,
  showSupplierPreview,
}: {
  id: string
  open: boolean
  onClose: () => void
  personnelId?: string
  initialMonthlyLimit?: number
  initialAvailableCredit?: number
  showSupplierPreview: boolean
}) {
  const setTerms = useSetPurchaseTerms(id)

  const totalInput = useNumberInput(0)
  const downInput = useNumberInput(0)
  const [installmentCount, setInstallmentCount] = useState(1)
  const [formError, setFormError] = useState<string | null>(null)
  const [creditInfo, setCreditInfo] = useState<{
    monthlyLimit: number
    availableCredit: number
    loading: boolean
  }>({ monthlyLimit: initialMonthlyLimit ?? 0, availableCredit: initialAvailableCredit ?? 0, loading: false })

  const total = parseInt(totalInput.display.replace(/,/g, ''), 10) || 0
  const down = parseInt(downInput.display.replace(/,/g, ''), 10) || 0
  const amountToSupplier = total - down

  const supplierInstallmentValue = installmentCount > 1 && amountToSupplier > 0
    ? Math.floor(amountToSupplier / installmentCount / 1000000) * 1000000
    : 0
  const supplierMonthAmount = installmentCount > 1
    ? amountToSupplier - (supplierInstallmentValue * installmentCount)
    : amountToSupplier

  const personnelTerms = total > 0
    ? calculatePurchaseTerms({
        totalAmount: total,
        downPayment: down,
        installmentCount,
        serviceFeeRate: DEFAULT_SERVICE_FEE_RATE,
      })
    : null

  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      totalInput.reset(0)
      downInput.reset(0)
      setInstallmentCount(1)
      setFormError(null)
    }
  }

  useEffect(() => {
    if (!open || !personnelId) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    setCreditInfo((prev) => ({ ...prev, loading: true }))
    fetch(`/api/personnel/${personnelId}/credit-summary`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setCreditInfo({
            monthlyLimit: data.data.monthlyLimit,
            availableCredit: data.data.availableCredit,
            loading: false,
          })
        } else {
          setCreditInfo((prev) => ({ ...prev, loading: false }))
        }
      })
      .catch(() => setCreditInfo((prev) => ({ ...prev, loading: false })))
  }, [open, personnelId])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    if (total <= 0) { setFormError('مبلغ کل خرید الزامی است'); return }
    if (down >= total) { setFormError('پیش‌پرداخت باید کمتر از مبلغ کل باشد'); return }
    if (installmentCount < 1) { setFormError('تعداد اقساط باید حداقل ۱ باشد'); return }
    const submitInstallmentValue = installmentCount > 1
      ? (showSupplierPreview ? supplierInstallmentValue : (personnelTerms?.installmentValue ?? 0))
      : Math.max(1, personnelTerms?.monthAmount ?? amountToSupplier)
    if (installmentCount > 1 && submitInstallmentValue <= 0 && total > down) {
      setFormError('مبلغ قسط محاسبه نشد — مقادیر را بررسی کنید')
      return
    }
    await setTerms.mutateAsync({
      totalAmount: total,
      downPayment: down,
      installmentCount,
      installmentValue: submitInstallmentValue,
    })
    onClose()
  }

  const previewInstallmentValue = showSupplierPreview
    ? supplierInstallmentValue
    : (personnelTerms?.installmentValue ?? 0)
  const previewMonthAmount = showSupplierPreview
    ? supplierMonthAmount
    : (personnelTerms?.monthAmount ?? 0)
  const previewFirstMonth = previewInstallmentValue + previewMonthAmount

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تعیین مبلغ و شرایط اقساط</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="set-terms-form" onSubmit={onSubmit}>
            {personnelId && (
              <PersonnelCreditBanner
                className="mb-4"
                monthlyLimit={creditInfo.monthlyLimit}
                availableCredit={creditInfo.availableCredit}
                loading={creditInfo.loading}
              />
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <AmountInput label="مبلغ کل خرید (ریال)" required input={totalInput} />
              <AmountInput label="پیش‌پرداخت (ریال)" input={downInput} />
              <div className="space-y-1.5">
                <Label>تعداد اقساط <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  min={1}
                  max={120}
                  value={installmentCount}
                  onChange={(e) => setInstallmentCount(Math.max(1, parseInt(e.target.value) || 1))}
                />
              </div>
            </div>

            {total > 0 && showSupplierPreview && (
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2 text-sm mt-4">
                <p className="text-xs font-medium text-muted-foreground mb-2">پیش‌نمایش مبالغ (مبلغ قابل دریافت فروشگاه)</p>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">مبلغ قابل پرداخت به فروشگاه:</span>
                  <span className="font-medium">{formatCurrency(amountToSupplier)}</span>
                </div>
                {installmentCount > 1 ? (
                  <>
                    <div className="flex justify-between border-t border-border pt-2">
                      <span className="text-muted-foreground">مبلغ قابل پرداخت ماه اول:</span>
                      <span className="font-bold text-success">{formatCurrency(previewFirstMonth)}</span>
                    </div>
                    {supplierMonthAmount > 0 && (
                      <div className="flex justify-between text-xs ps-4">
                        <span className="text-muted-foreground">• قسط ماهیانه:</span>
                        <span>{formatCurrency(supplierInstallmentValue)}</span>
                      </div>
                    )}
                    {supplierMonthAmount > 0 && (
                      <div className="flex justify-between text-xs ps-4">
                        <span className="text-muted-foreground">• مبلغ اضافی:</span>
                        <span>{formatCurrency(supplierMonthAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-border pt-2">
                      <span className="text-muted-foreground">
                        {installmentCount === 2 ? 'ماه دوم:' : `ماه دوم تا ${installmentCount}م:`}
                      </span>
                      <span className="font-medium text-primary">{formatCurrency(supplierInstallmentValue)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between border-t border-border pt-2">
                    <span className="text-muted-foreground">مبلغ قابل پرداخت (یک‌قسطه):</span>
                    <span className="font-bold text-success">{formatCurrency(supplierMonthAmount)}</span>
                  </div>
                )}
                <p className="text-xs text-muted-foreground pt-1">
                  * اقساط به 100,000 تومان رُند می‌شوند و باقیمانده به ماه اول اضافه می‌گردد
                </p>
              </div>
            )}

            {total > 0 && !showSupplierPreview && personnelTerms && (
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2 text-sm mt-4">
                <p className="text-xs font-medium text-muted-foreground mb-2">پیش‌نمایش محاسبات (شامل کارمزد خدمات برای پرسنل)</p>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">هزینه خدمات ({(DEFAULT_SERVICE_FEE_RATE * 100).toFixed(0)}%):</span>
                  <span className="font-medium text-warning">{formatCurrency(personnelTerms.serviceFee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">مبلغ بدهی پرسنل:</span>
                  <span className="font-medium">{formatCurrency(personnelTerms.remainingAmount)}</span>
                </div>
                {installmentCount > 1 ? (
                  <>
                    <div className="flex justify-between border-t border-border pt-2">
                      <span className="text-muted-foreground">کسر ماه اول از اعتبار:</span>
                      <span className="font-bold text-success">{formatCurrency(previewFirstMonth)}</span>
                    </div>
                    <div className="flex justify-between text-xs ps-4">
                      <span className="text-muted-foreground">• قسط ماهیانه:</span>
                      <span>{formatCurrency(personnelTerms.installmentValue)}</span>
                    </div>
                    {personnelTerms.monthAmount > 0 && (
                      <div className="flex justify-between text-xs ps-4">
                        <span className="text-muted-foreground">• مبلغ اضافی ماه اول:</span>
                        <span>{formatCurrency(personnelTerms.monthAmount)}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex justify-between border-t border-border pt-2">
                    <span className="text-muted-foreground">کسر یک‌جا از اعتبار:</span>
                    <span className="font-bold text-success">{formatCurrency(personnelTerms.monthAmount)}</span>
                  </div>
                )}
                <p className="text-xs text-muted-foreground pt-1">
                  * کنترل نهایی اعتبار هنگام بارگزاری فاکتور و ثبت قسط انجام می‌شود
                </p>
              </div>
            )}

            {formError && <p className="text-sm text-destructive mt-2">{formError}</p>}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button variant="primary" type="submit" form="set-terms-form" disabled={setTerms.isPending}>
            {setTerms.isPending ? 'در حال ذخیره...' : 'تأیید شرایط'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function PurchaseRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { data: session } = useSession()
  const role = (session?.user as any)?.role ?? ''
  const isFullAccess = FULL_ACCESS_ROLES.includes(role)
  const isSupplier = SUPPLIER_ROLES.includes(role)
  const isPersonnel = role === 'PERSONNEL'

  const { data, isLoading } = usePurchaseRequest(id)
  const item = data?.data

  const personnelConfirm = usePersonnelConfirmPurchase(id)
  const completePurchase = useCompletePurchase(id)
  const rejectRequest = useRejectPurchaseRequest(id)

  const [showSetTerms, setShowSetTerms] = useState(false)
  const [showConfirmDialog, setShowConfirmDialog] = useState<'personnel-confirm' | 'complete' | null>(null)
  const [showRejectDialog, setShowRejectDialog] = useState(false)

  if (isLoading) {
    return (
      <Container>
        <div className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </Container>
    )
  }

  if (!item) return null

  const statusLabel = purchaseRequestStatusLabels[item.status] ?? item.status
  const statusVariant = (purchaseRequestStatusVariants[item.status] as any) ?? 'secondary'
  const nextAction = PURCHASE_REQUEST_NEXT_ACTION[item.status]

  const statusOrder = ['PENDING', 'TERMS_SET', 'CONFIRMED', 'COMPLETED']
  // activeStep: مرحله‌ای که الان در حال انجام است (1-based از ۱ تا ۴)
  // PENDING→2 (مرحله 1 done، مرحله 2 active)
  // TERMS_SET→3 (مراحل 1,2 done، مرحله 3 active)
  // CONFIRMED→4 (مراحل 1,2,3 done، مرحله 4 active)
  // COMPLETED→5 (همه done)
  const activeStep = statusOrder.indexOf(item.status) + 2

  const canSetTerms = (isFullAccess || isSupplier) && item.status === 'PENDING'
  const canPersonnelConfirm = (isFullAccess || isPersonnel) && item.status === 'TERMS_SET'
  const canComplete = (isFullAccess || isSupplier) && item.status === 'CONFIRMED'
  const canReject = isFullAccess && !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(item.status)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>جزئیات درخواست خرید اعتباری</ToolbarTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={statusVariant} appearance="light" size="sm">{statusLabel}</Badge>
              <span className="text-xs text-muted-foreground">{toJalali(item.createdAt)}</span>
            </div>
          </ToolbarHeading>
          <ToolbarActions>
            {canSetTerms && (
              <Button variant="primary" size="sm" onClick={() => setShowSetTerms(true)}>
                <KeenIcon icon="setting-2" className="me-1.5 size-4" />
                تعیین شرایط خرید
              </Button>
            )}
            {canPersonnelConfirm && (
              <Button variant="primary" size="sm" onClick={() => setShowConfirmDialog('personnel-confirm')}>
                <KeenIcon icon="check-circle" className="me-1.5 size-4" />
                تأیید خرید
              </Button>
            )}
            {canComplete && (
              <Button variant="primary" size="sm" onClick={() => setShowConfirmDialog('complete')}>
                <KeenIcon icon="file-up" className="me-1.5 size-4" />
                بارگزاری فاکتور و تکمیل
              </Button>
            )}
            {canReject && (
              <Button variant="outline" size="sm" onClick={() => setShowRejectDialog(true)}>
                <KeenIcon icon="cross-circle" className="me-1.5 size-4" />
                رد / لغو
              </Button>
            )}
            <Link href="/dashboard/purchase-requests">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:grid-cols-3">
          {/* ستون اصلی */}
          <div className="lg:col-span-2 space-y-5">

            {(isSupplier || isFullAccess) && item.status === 'CONFIRMED' && (
              <Card className="border-warning/30 bg-warning/5">
                <CardContent className="flex gap-3 py-4">
                  <KeenIcon icon="information-2" className="size-5 shrink-0 text-warning mt-0.5" />
                  <div className="text-sm space-y-1">
                    <p className="font-medium text-foreground">قبل از تحویل کالا به پرسنل</p>
                    <p className="text-muted-foreground">
                      حتماً با بارگزاری فاکتور، فرایند خرید اعتباری را تکمیل کنید تا قسط در حساب پرسنل ثبت شود و
                      واریزی‌های مربوط به این خرید برای فروشگاه در سامانه زمان‌بندی گردد. تحویل کالا بدون تکمیل
                      فرایند، ثبت قسط و قطعیت واریز را تضمین نمی‌کند.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {isPersonnel && item.status === 'CONFIRMED' && (
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="flex gap-3 py-4">
                  <KeenIcon icon="time" className="size-5 shrink-0 text-primary mt-0.5" />
                  <div className="text-sm space-y-1">
                    <p className="font-medium text-foreground">در انتظار تکمیل توسط فروشگاه</p>
                    <p className="text-muted-foreground">
                      پس از بارگزاری فاکتور توسط فروشگاه، قسط این خرید در حساب شما ثبت می‌شود و از اعتبار ماهانه
                      شما کسر خواهد شد. تا قبل از آن، قسطی در پنل شما نمایش داده نمی‌شود.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {isPersonnel && item.status === 'COMPLETED' && (
              <Card className="border-success/30 bg-success/5">
                <CardContent className="flex gap-3 py-4">
                  <KeenIcon icon="check-circle" className="size-5 shrink-0 text-success mt-0.5" />
                  <div className="text-sm space-y-2">
                    <p className="font-medium text-foreground">قسط ثبت شد</p>
                    <p className="text-muted-foreground">
                      خرید اعتباری تکمیل شده و قسط در حساب شما ثبت شده است. جزئیات را در بخش اقساط مشاهده کنید.
                    </p>
                    <Link href="/dashboard/installments">
                      <Button variant="outline" size="sm">
                        <KeenIcon icon="wallet" className="me-1.5 size-4" />
                        مشاهده اقساط
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* اطلاعات پایه */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">اطلاعات درخواست</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">پرسنل</p>
                  <p className="text-sm font-medium">
                    {item.personnel ? `${item.personnel.firstName} ${item.personnel.lastName}` : '—'}
                  </p>
                  {item.personnel?.personnelCode && (
                    <p className="text-xs text-muted-foreground">{item.personnel.personnelCode}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">فروشگاه</p>
                  <p className="text-sm font-medium">{item.supplier?.name ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">اعتبار باقیمانده</p>
                  <p className={`text-sm font-medium ${Number(item.creditInfo?.availableCredit ?? 0) > 0 ? 'text-success' : 'text-destructive'}`}>
                    {item.creditInfo != null ? formatCurrency(Number(item.creditInfo.availableCredit)) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">تاریخ درخواست</p>
                  <p className="text-sm">{toJalaliDateTime(item.requestDate)}</p>
                </div>
                {item.requestNote && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground mb-1">توضیحات</p>
                    <p className="text-sm">{item.requestNote}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* شرایط خرید */}
            {item.totalAmount && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">شرایط خرید (تعیین‌شده توسط فروشگاه)</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {isSupplier ? (
                    <>
                      {/* نمایش برای فروشگاه - بدون کارمزد */}
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">مبلغ کل خرید</p>
                        <p className="text-sm font-bold">{formatCurrency(Number(item.totalAmount))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">پیش‌پرداخت</p>
                        <p className="text-sm font-bold">{formatCurrency(Number(item.downPayment ?? 0))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">مبلغ قابل پرداخت</p>
                        <p className="text-sm font-bold text-success">{formatCurrency(Number(item.totalAmount ?? 0) - Number(item.downPayment ?? 0))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">تعداد اقساط</p>
                        <p className="text-sm font-bold">{item.installmentCount} قسط</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">هر قسط (ماهانه)</p>
                        <p className="text-sm font-bold text-primary">{formatCurrency(Number(item.installmentValue))}</p>
                      </div>
                      {Number(item.monthAmount ?? 0) > 0 && (
                        <div className="rounded-lg bg-muted/30 px-4 py-3">
                          <p className="text-xs text-muted-foreground mb-1">مبلغ ماه اول (اضافی)</p>
                          <p className="text-sm font-bold text-info">{formatCurrency(Number(item.monthAmount))}</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* نمایش برای پرسنل و نقش‌های مدیریتی — با کارمزد */}
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">مبلغ کل</p>
                        <p className="text-sm font-bold">{formatCurrency(Number(item.totalAmount))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">پیش‌پرداخت</p>
                        <p className="text-sm font-bold">{formatCurrency(Number(item.downPayment ?? 0))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">
                          هزینه خدمات ({formatServiceFeeRate(Number(item.serviceFee ?? 0), Number(item.totalAmount ?? 0))})
                        </p>
                        <p className="text-sm font-bold text-warning">{formatCurrency(Number(item.serviceFee ?? 0))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">مبلغ بدهی</p>
                        <p className="text-sm font-bold">{formatCurrency(Number(item.totalAmount ?? 0) - Number(item.downPayment ?? 0) + Number(item.serviceFee ?? 0))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">تعداد اقساط</p>
                        <p className="text-sm font-bold">{item.installmentCount} قسط</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">هر قسط (ماهانه)</p>
                        <p className="text-sm font-bold text-primary">{formatCurrency(Number(item.installmentValue))}</p>
                      </div>
                      {Number(item.monthAmount ?? 0) > 0 && (
                        <div className="rounded-lg bg-muted/30 px-4 py-3">
                          <p className="text-xs text-muted-foreground mb-1">مبلغ ماه اول (اضافی)</p>
                          <p className="text-sm font-bold text-info">{formatCurrency(Number(item.monthAmount))}</p>
                        </div>
                      )}
                    </>
                  )}
                  {item.termsSetAt && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-muted-foreground">تاریخ تعیین شرایط: {toJalaliDateTime(item.termsSetAt)}</p>
                      {item.termsSetBy && <p className="text-xs text-muted-foreground">توسط: {item.termsSetBy.name}</p>}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* معرفی‌نامه‌ها */}
            {item.introductions?.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">معرفی‌نامه‌های صادرشده</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {item.introductions.map((intro: { id: string; introNumber: string; status: string; expiryDate: string }) => (
                    <Link
                      key={intro.id}
                      href={`/dashboard/introductions/${intro.id}`}
                      className="flex items-center justify-between rounded-lg border border-border px-4 py-3 hover:bg-muted/30 transition-colors"
                    >
                      <span className="text-sm font-medium">{intro.introNumber}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">تا {toJalali(intro.expiryDate)}</span>
                        <KeenIcon icon="arrow-left" className="size-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* دکمه صدور معرفی‌نامه */}
            {/* {isFullAccess && item.status === 'CONFIRMED' && (
              <Card className="border-dashed border-primary/30 bg-primary/5">
                <CardContent className="flex items-center justify-between py-4">
                  <div>
                    <p className="text-sm font-medium">صدور معرفی‌نامه</p>
                    <p className="text-xs text-muted-foreground">پس از تأیید پرسنل، می‌توانید معرفی‌نامه صادر کنید</p>
                  </div>
                  <Link href={`/dashboard/introductions/new?purchaseRequestId=${id}`}>
                    <Button variant="primary" size="sm">
                      <KeenIcon icon="file-text" className="me-1.5 size-4" />
                      صدور معرفی‌نامه
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )} */}
          </div>

          {/* ستون سمت — workflow */}
          <div className="space-y-5">
            {/* QR Card - بالای مراحل فرآیند */}
            {item.introduction && (
              <IntroductionCard
                introduction={item.introduction}
                personnel={item.personnel}
                supplier={item.supplier}
                purchaseRequestId={id}
              />
            )}

            {/* کارت صدور معرفی‌نامه - فقط در PENDING */}
            {item.status === 'PENDING' && (
              <>
                {/* اگر intro صادر نشده و هنوز terms set نشده - نمایش کارت صدور */}
                {!item.termsSetAt && !item.introduction && (isPersonnel || isFullAccess) && (
                  <IntroductionIssueCard purchaseRequest={item} userRole={session?.user?.role} />
                )}
              </>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">مراحل فرآیند</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <WorkflowStep step={1} label="ثبت درخواست توسط پرسنل" done={activeStep > 1} active={activeStep === 1} />
                <WorkflowStep step={2} label="تعیین شرایط توسط فروشگاه" done={activeStep > 2} active={activeStep === 2} />
                <WorkflowStep step={3} label="تأیید خرید توسط پرسنل" done={activeStep > 3} active={activeStep === 3} />
                <WorkflowStep step={4} label="بارگزاری فاکتور، کنترل اعتبار و ثبت قسط" done={activeStep > 4} active={activeStep === 4} />

                {nextAction && (
                  <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
                    <p className="text-xs font-medium text-primary mb-0.5">اقدام فعلی:</p>
                    <p className="text-sm">{nextAction.label}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* تاریخچه */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">تاریخچه</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {item.requestDate && <div className="flex justify-between"><span className="text-muted-foreground">تاریخ درخواست</span><span>{toJalali(item.requestDate)}</span></div>}
                {item.createdAt && <div className="flex justify-between"><span className="text-muted-foreground">ثبت در سیستم</span><span>{toJalali(item.createdAt)}</span></div>}
                {item.termsSetAt && <div className="flex justify-between"><span className="text-muted-foreground">تعیین شرایط</span><span>{toJalali(item.termsSetAt)}</span></div>}
                {item.personnelConfirmedAt && <div className="flex justify-between"><span className="text-muted-foreground">تأیید پرسنل</span><span>{toJalali(item.personnelConfirmedAt)}</span></div>}
                {item.completedAt && <div className="flex justify-between"><span className="text-muted-foreground">تکمیل خرید</span><span>{toJalali(item.completedAt)}</span></div>}
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>

      {/* Dialogs */}
      <SetTermsDialog
        id={id}
        open={showSetTerms}
        onClose={() => setShowSetTerms(false)}
        personnelId={item.personnel?.id}
        initialMonthlyLimit={Number(item.creditInfo?.monthlyLimit ?? 0)}
        initialAvailableCredit={Number(item.creditInfo?.availableCredit ?? 0)}
        showSupplierPreview={isSupplier}
      />

      <AlertDialog open={showConfirmDialog === 'personnel-confirm'} onOpenChange={(v) => { if (!v) setShowConfirmDialog(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأیید خرید</AlertDialogTitle>
            <AlertDialogDescription>
              آیا شرایط خرید (مبلغ {item.totalAmount ? formatCurrency(Number(item.totalAmount)) : '—'} ریال در {item.installmentCount ?? '—'} قسط {item.installmentValue ? formatCurrency(Number(item.installmentValue)) : '—'} ریالی) را تأیید می‌کنید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { await personnelConfirm.mutateAsync(); setShowConfirmDialog(null) }}>
              بله، تأیید می‌کنم
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* دیالوگ تکمیل خرید و بارگزاری فاکتور */}
      <CompleteDialog
        open={showConfirmDialog === 'complete'}
        onClose={() => setShowConfirmDialog(null)}
        personnelId={item.personnel?.id}
        initialMonthlyLimit={Number(item.creditInfo?.monthlyLimit ?? 0)}
        initialAvailableCredit={Number(item.creditInfo?.availableCredit ?? 0)}
        firstMonthPayment={
          item.installmentCount && item.installmentValue != null
            ? Number(item.installmentValue) + Number(item.monthAmount ?? 0)
            : 0
        }
        isFullAccess={isFullAccess}
        purchaseCreatedAt={item.createdAt}
        onSubmit={async (data) => {
          await completePurchase.mutateAsync(data)
          setShowConfirmDialog(null)
          router.refresh()
        }}
      />

      <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>رد یا لغو درخواست</AlertDialogTitle>
            <AlertDialogDescription>آیا می‌خواهید این درخواست را رد یا لغو کنید؟</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                await rejectRequest.mutateAsync({ status: 'REJECTED', rejectionNote: '' })
                setShowRejectDialog(false)
                router.push('/dashboard/purchase-requests')
              }}
            >
              رد درخواست
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function CompleteDialog({
  open,
  onClose,
  onSubmit,
  personnelId,
  initialMonthlyLimit,
  initialAvailableCredit,
  firstMonthPayment,
  isFullAccess,
  purchaseCreatedAt,
}: {
  open: boolean
  onClose: () => void
  onSubmit: (data: { invoiceNumber: string; invoiceDate: string; invoiceFileUrl: string }) => Promise<void>
  personnelId?: string
  initialMonthlyLimit: number
  initialAvailableCredit: number
  firstMonthPayment: number
  isFullAccess: boolean
  purchaseCreatedAt?: string
}) {
  // پیش‌فرض تاریخ فاکتور برای مدیران: همان تاریخی که خرید اعتباری را ثبت کرده‌اند
  const defaultInvoiceDate = isFullAccess && purchaseCreatedAt
    ? new Date(purchaseCreatedAt).toISOString().split('T')[0]
    : ''
  const currentPeriod = getCurrentBillingPeriod()
  // غیرمدیران فقط می‌توانند در بازه‌ی دوره‌ی جاری تاریخ فاکتور ثبت کنند
  const dateMin = !isFullAccess ? currentPeriod.start.toISOString().split('T')[0] : undefined
  const dateMax = !isFullAccess ? new Date().toISOString().split('T')[0] : undefined

  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(defaultInvoiceDate)
  const [invoiceFileUrl, setInvoiceFileUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [creditInfo, setCreditInfo] = useState({
    monthlyLimit: initialMonthlyLimit,
    availableCredit: initialAvailableCredit,
    loading: false,
  })

  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setInvoiceNumber('')
      setInvoiceDate(defaultInvoiceDate)
      setInvoiceFileUrl('')
      setSubmitting(false)
      setCreditInfo({
        monthlyLimit: initialMonthlyLimit,
        availableCredit: initialAvailableCredit,
        loading: false,
      })
    }
  }

  useEffect(() => {
    if (!open || !personnelId) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    setCreditInfo((prev) => ({ ...prev, loading: true }))
    fetch(`/api/personnel/${personnelId}/credit-summary`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setCreditInfo({
            monthlyLimit: data.data.monthlyLimit,
            availableCredit: data.data.availableCredit,
            loading: false,
          })
        } else {
          setCreditInfo((prev) => ({ ...prev, loading: false }))
        }
      })
      .catch(() => setCreditInfo((prev) => ({ ...prev, loading: false })))
  }, [open, personnelId])

  const { monthlyLimit, availableCredit } = creditInfo
  const creditOk = availableCredit > 0 && (firstMonthPayment <= 0 || firstMonthPayment <= availableCredit)
  const isFormValid = Boolean(invoiceNumber.trim() && invoiceDate.trim() && invoiceFileUrl.trim()) && creditOk

  const handleSubmit = async () => {
    if (!isFormValid) {
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ invoiceNumber, invoiceDate, invoiceFileUrl })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>بارگزاری فاکتور و تکمیل خرید</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-sm">
            <p className="font-medium text-foreground mb-1">قبل از تحویل کالا</p>
            <p className="text-muted-foreground">
              با ثبت فاکتور، قسط در حساب پرسنل ایجاد می‌شود و واریزی‌های این خرید برای فروشگاه زمان‌بندی می‌گردد.
              تحویل کالا را پس از تکمیل موفق این مرحله انجام دهید.
            </p>
          </div>

          <PersonnelCreditBanner
            monthlyLimit={monthlyLimit}
            availableCredit={availableCredit}
            loading={creditInfo.loading}
          />

          {firstMonthPayment > 0 && (
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm flex justify-between">
              <span className="text-muted-foreground">مبلغ کسر ماه اول از اعتبار پرسنل:</span>
              <span className="font-medium">{formatCurrency(firstMonthPayment)}</span>
            </div>
          )}

          {availableCredit > 0 && firstMonthPayment > availableCredit && (
            <p className="text-sm text-destructive">
              اعتبار باقیمانده برای ثبت این قسط کافی نیست. ثبت فاکتور امکان‌پذیر نخواهد بود.
            </p>
          )}

          <div className="space-y-1.5">
            <Label>شماره فاکتور <span className="text-destructive">*</span></Label>
            <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="مثال: INV-12345" />
          </div>
          <div className="space-y-1.5">
            <Label>تاریخ فاکتور <span className="text-destructive">*</span></Label>
            <JalaliDatePicker
              value={invoiceDate}
              onChange={(v) => setInvoiceDate(v)}
              placeholder="انتخاب تاریخ فاکتور"
              minDate={dateMin}
              maxDate={dateMax}
            />
            {!isFullAccess && (
              <p className="text-xs text-muted-foreground">
                فقط در بازه‌ی دوره‌ی مالی جاری ({currentPeriod.label}) قابل انتخاب است
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>فایل فاکتور <span className="text-destructive">*</span></Label>
            <FileUpload
              bucket="invoices"
              folder={`${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}`}
              accept="application/pdf,image/*"
              maxSize={10}
              value={invoiceFileUrl}
              onUploadComplete={(url) => setInvoiceFileUrl(url)}
              autoUpload={true}
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submitting}>انصراف</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={!isFormValid || submitting}>
            {submitting ? 'در حال ثبت...' : 'تکمیل خرید'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
