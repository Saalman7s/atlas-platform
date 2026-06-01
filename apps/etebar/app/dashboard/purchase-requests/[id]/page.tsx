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
import { purchaseRequestSetTermsSchema } from '@/lib/validations/introduction-request'
import { useForm } from 'react-hook-form'
import { formatCurrency } from '@/lib/utils'
import { useNumberInput } from '@/hooks/use-number-input'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { KeenIcon } from '@/components/ui/keenicons'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FileUpload } from '@/components/ui/file-upload'
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Skeleton } from '@/components/ui/skeleton'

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

interface SetTermsData { totalAmount: number; downPayment: number; installmentCount: number; installmentValue: number }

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

function SetTermsDialog({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const setTerms = useSetPurchaseTerms(id)

  const totalInput = useNumberInput(0)
  const downInput = useNumberInput(0)
  const [installmentCount, setInstallmentCount] = useState(1)
  const [formError, setFormError] = useState<string | null>(null)

  // محاسبات برای نمایش به فروشگاه (بدون هزینه خدمات)
  const total = parseInt(totalInput.display.replace(/,/g, ''), 10) || 0
  const down = parseInt(downInput.display.replace(/,/g, ''), 10) || 0
  const amountToSupplier = total - down // مبلغی که به فروشگاه پرداخت می‌شود
  
  // رُندسازی به 100,000 تومان (1,000,000 ریال)
  const installmentValue = installmentCount > 1 && amountToSupplier > 0
    ? Math.floor(amountToSupplier / installmentCount / 1000000) * 1000000
    : 0
  
  // مبلغ ماه اول (شامل باقیمانده رُندسازی)
  const monthAmount = installmentCount > 1 
    ? amountToSupplier - (installmentValue * installmentCount)
    : amountToSupplier

  // ریست فرم وقتی dialog باز می‌شه
  useEffect(() => {
    if (open) {
      totalInput.reset(0)
      downInput.reset(0)
      setInstallmentCount(1)
      setFormError(null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    if (total <= 0) { setFormError('مبلغ کل خرید الزامی است'); return }
    if (down >= total) { setFormError('پیش‌پرداخت باید کمتر از مبلغ کل باشد'); return }
    if (installmentCount < 1) { setFormError('تعداد اقساط باید حداقل ۱ باشد'); return }
    if (installmentCount > 1 && installmentValue <= 0) { setFormError('مبلغ قسط محاسبه نشد — مقادیر را بررسی کنید'); return }
    await setTerms.mutateAsync({ totalAmount: total, downPayment: down, installmentCount, installmentValue })
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تعیین مبلغ و شرایط اقساط</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="set-terms-form" onSubmit={onSubmit}>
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
            
            {total > 0 && (
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2 text-sm mt-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">مبلغ قابل پرداخت به فروشگاه:</span>
                  <span className="font-medium">{formatCurrency(amountToSupplier)}</span>
                </div>
                {installmentCount > 1 ? (
                  <>
                    <div className="flex justify-between border-t border-border pt-2">
                      <span className="text-muted-foreground">مبلغ قابل پرداخت ماه اول:</span>
                      <span className="font-bold text-success">{formatCurrency(installmentValue + monthAmount)}</span>
                    </div>
                    {monthAmount > 0 && (
                      <div className="flex justify-between text-xs ps-4">
                        <span className="text-muted-foreground">• قسط ماهیانه:</span>
                        <span>{formatCurrency(installmentValue)}</span>
                      </div>
                    )}
                    {monthAmount > 0 && (
                      <div className="flex justify-between text-xs ps-4">
                        <span className="text-muted-foreground">• مبلغ اضافی:</span>
                        <span>{formatCurrency(monthAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-border pt-2">
                      <span className="text-muted-foreground">
                        {installmentCount === 2 ? 'ماه دوم:' : `ماه دوم تا ${installmentCount}م:`}
                      </span>
                      <span className="font-medium text-primary">{formatCurrency(installmentValue)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between border-t border-border pt-2">
                    <span className="text-muted-foreground">مبلغ قابل پرداخت (یک‌قسطه):</span>
                    <span className="font-bold text-success">{formatCurrency(monthAmount)}</span>
                  </div>
                )}
                <p className="text-xs text-muted-foreground pt-1">
                  * اقساط به 100,000 تومان رُند می‌شوند و باقیمانده به ماه اول اضافه می‌گردد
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
                  <p className="text-sm font-medium text-success">
                    {item.creditInfo?.availableCredit ? formatCurrency(Number(item.creditInfo.availableCredit)) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">تاریخ ثبت</p>
                  <p className="text-sm">{toJalaliDateTime(item.createdAt)}</p>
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
                      {/* نمایش برای پرسنل - با کارمزد */}
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">مبلغ کل</p>
                        <p className="text-sm font-bold">{formatCurrency(Number(item.totalAmount))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">پیش‌پرداخت</p>
                        <p className="text-sm font-bold">{formatCurrency(Number(item.downPayment ?? 0))}</p>
                      </div>
                      <div className="rounded-lg bg-muted/30 px-4 py-3">
                        <p className="text-xs text-muted-foreground mb-1">هزینه خدمات (2%)</p>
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
                    <div className="rounded-lg bg-muted/30 px-4 py-3">
                      <p className="text-xs text-muted-foreground mb-1">مبلغ ماه اول (اضافی)</p>
                      <p className="text-sm font-bold text-info">{formatCurrency(Number(item.monthAmount))}</p>
                    </div>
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
            <Card>
              <CardHeader>
                <CardTitle className="text-base">مراحل فرآیند</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <WorkflowStep step={1} label="ثبت درخواست توسط پرسنل" done={activeStep > 1} active={activeStep === 1} />
                <WorkflowStep step={2} label="تعیین شرایط توسط فروشگاه" done={activeStep > 2} active={activeStep === 2} />
                <WorkflowStep step={3} label="تأیید خرید توسط پرسنل" done={activeStep > 3} active={activeStep === 3} />
                <WorkflowStep step={4} label="بارگزاری فاکتور و ایجاد قسط" done={activeStep > 4} active={activeStep === 4} />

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
                {item.createdAt && <div className="flex justify-between"><span className="text-muted-foreground">ثبت درخواست</span><span>{toJalali(item.createdAt)}</span></div>}
                {item.termsSetAt && <div className="flex justify-between"><span className="text-muted-foreground">تعیین شرایط</span><span>{toJalali(item.termsSetAt)}</span></div>}
                {item.personnelConfirmedAt && <div className="flex justify-between"><span className="text-muted-foreground">تأیید پرسنل</span><span>{toJalali(item.personnelConfirmedAt)}</span></div>}
                {item.completedAt && <div className="flex justify-between"><span className="text-muted-foreground">تکمیل خرید</span><span>{toJalali(item.completedAt)}</span></div>}
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>

      {/* Dialogs */}
      <SetTermsDialog id={id} open={showSetTerms} onClose={() => setShowSetTerms(false)} />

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
}: {
  open: boolean
  onClose: () => void
  onSubmit: (data: { invoiceNumber: string; invoiceDate: string; invoiceFileUrl: string }) => Promise<void>
}) {
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [invoiceDate, setInvoiceDate] = useState('')
  const [invoiceFileUrl, setInvoiceFileUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setInvoiceNumber('')
      setInvoiceDate('')
      setInvoiceFileUrl('')
      setSubmitting(false)
    }
  }, [open])

  const isFormValid = Boolean(invoiceNumber.trim() && invoiceDate.trim() && invoiceFileUrl.trim())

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
          <div className="space-y-1.5">
            <Label>شماره فاکتور <span className="text-destructive">*</span></Label>
            <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="مثال: INV-12345" />
          </div>
          <div className="space-y-1.5">
            <Label>تاریخ فاکتور <span className="text-destructive">*</span></Label>
            <JalaliDatePicker value={invoiceDate} onChange={(v) => setInvoiceDate(v)} placeholder="انتخاب تاریخ فاکتور" />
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
