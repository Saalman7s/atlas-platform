'use client'

import Link from 'next/link'
import { CheckCircle2, Clock, XCircle, Ban, FileSearch, User, Building2, CreditCard, CalendarDays, StickyNote } from 'lucide-react'
import { useCredit, useUpdateCreditStatus } from '@/hooks/use-credits'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/utils/format'
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'
import { CreditStatusBadge } from './credit-status-badge'
import { creditStatusLabels, CREDIT_STATUS_TRANSITIONS } from '@/lib/constants/credit'
import { cn } from '@/lib/utils'

function Row({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: React.ElementType }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 py-3 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground sm:w-44 shrink-0 flex items-center gap-1.5">
        {Icon && <Icon className="size-3.5 opacity-60" />}
        {label}
      </span>
      <span className="text-sm font-medium">{value ?? '—'}</span>
    </div>
  )
}

interface TimelineStep {
  key: string
  label: string
  description: string
  icon: React.ElementType
  variant: 'success' | 'warning' | 'info' | 'destructive' | 'muted'
  date?: string | null
  note?: string | null
  actor?: string | null
}

function buildTimeline(credit: any): TimelineStep[] {
  const steps: TimelineStep[] = []
  const status = credit.status as string

  const statusOrder = ['PENDING', 'FINANCIAL_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED']
  const currentIdx = statusOrder.indexOf(status)

  steps.push({
    key: 'PENDING',
    label: 'ثبت درخواست',
    description: 'درخواست اعتبار در سیستم ثبت شد',
    icon: Clock,
    variant: currentIdx >= 0 ? 'success' : 'muted',
    date: credit.createdAt,
    actor: credit.createdBy ? `${credit.createdBy.name ?? credit.createdBy.email}` : null,
  })

  if (status === 'FINANCIAL_REVIEW' || status === 'APPROVED') {
    steps.push({
      key: 'FINANCIAL_REVIEW',
      label: 'بررسی مالی',
      description: 'درخواست در صف بررسی واحد مالی قرار گرفت',
      icon: FileSearch,
      variant: status === 'FINANCIAL_REVIEW' ? 'warning' : 'success',
      date: credit.updatedAt,
      note: credit.reviewNote,
    })
  }

  if (status === 'APPROVED') {
    steps.push({
      key: 'APPROVED',
      label: 'تأیید نهایی',
      description: 'درخواست اعتبار تأیید و فعال شد',
      icon: CheckCircle2,
      variant: 'success',
      date: credit.approvedAt,
      actor: credit.approvedBy ? `${credit.approvedBy.name ?? credit.approvedBy.email}` : null,
      note: credit.reviewNote,
    })
  }

  if (status === 'REJECTED') {
    steps.push({
      key: 'REJECTED',
      label: 'رد درخواست',
      description: 'درخواست اعتبار رد شد',
      icon: XCircle,
      variant: 'destructive',
      date: credit.updatedAt,
      note: credit.reviewNote,
    })
  }

  if (status === 'CANCELLED') {
    steps.push({
      key: 'CANCELLED',
      label: 'لغو درخواست',
      description: 'درخواست اعتبار لغو شد',
      icon: Ban,
      variant: 'destructive',
      date: credit.updatedAt,
      note: credit.reviewNote,
    })
  }

  if (status === 'PENDING') {
    steps.push({
      key: 'PENDING_NEXT',
      label: 'در انتظار بررسی',
      description: 'منتظر اقدام مدیر یا واحد مالی',
      icon: Clock,
      variant: 'muted',
      date: null,
    })
  }

  return steps
}

const variantStyles: Record<string, string> = {
  success: 'bg-success/10 text-success border-success/30',
  warning: 'bg-warning/10 text-warning border-warning/30',
  info: 'bg-info/10 text-info border-info/30',
  destructive: 'bg-destructive/10 text-destructive border-destructive/30',
  muted: 'bg-muted/40 text-muted-foreground border-border',
}

const lineStyles: Record<string, string> = {
  success: 'bg-success/40',
  warning: 'bg-warning/40',
  info: 'bg-info/40',
  destructive: 'bg-destructive/40',
  muted: 'bg-border',
}

export function CreditDetail({ id }: { id: string }) {
  const { data, isLoading } = useCredit(id)
  const updateStatus = useUpdateCreditStatus(id)
  const credit = data?.data

  if (isLoading) {
    return (
      <>
        <Container><Skeleton className="h-16 w-full" /></Container>
        <Container><Skeleton className="h-96 w-full rounded-xl" /></Container>
      </>
    )
  }
  if (!credit) {
    return (
      <Container>
        <div className="card p-12 text-center text-muted-foreground">
          <KeenIcon icon="document" className="text-4xl mb-3 mx-auto block" />
          <p>اعتبار یافت نشد</p>
        </div>
      </Container>
    )
  }

  const timeline = buildTimeline(credit)
  const allowedTransitions = CREDIT_STATUS_TRANSITIONS[credit.status] ?? []
  const transitionLabels: Record<string, string> = {
    FINANCIAL_REVIEW: 'ارسال به بررسی مالی',
    APPROVED: 'تأیید',
    REJECTED: 'رد',
    CANCELLED: 'لغو',
  }
  const transitionVariants: Record<string, 'primary' | 'secondary' | 'destructive' | 'outline'> = {
    FINANCIAL_REVIEW: 'primary',
    APPROVED: 'secondary',
    REJECTED: 'destructive',
    CANCELLED: 'outline',
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>جزئیات درخواست اعتبار</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              ثبت شده در {toJalali(credit.createdAt)}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            {allowedTransitions.map((s) => (
              <Button
                key={s}
                variant={transitionVariants[s] ?? 'outline'}
                size="sm"
                disabled={updateStatus.isPending}
                onClick={() => updateStatus.mutate({ status: s as any })}
              >
                {transitionLabels[s] ?? s}
              </Button>
            ))}
            <Link href="/dashboard/credits">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid lg:grid-cols-3 gap-5">
          {/* اطلاعات اصلی */}
          <div className="lg:col-span-2 space-y-5">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <CreditCard className="size-4 text-primary" />
                    اطلاعات اعتبار
                  </h3>
                  <CreditStatusBadge status={credit.status} />
                </div>
              </CardHeader>
              <CardContent>
                <Row label="پرسنل" icon={User}
                  value={credit.personnel
                    ? <Link href={`/dashboard/personnel/${credit.personnel.id}`} className="font-semibold hover:text-primary transition-colors">
                        {credit.personnel.firstName} {credit.personnel.lastName}
                      </Link>
                    : '—'}
                />
                <Row label="کد پرسنلی" value={<span className="font-mono text-xs">{credit.personnel?.personnelCode}</span>} />
                <Row label="تأمین‌کننده" icon={Building2} value={credit.supplier?.name} />
                <Row label="سقف ماهانه" icon={CreditCard}
                  value={<span className="font-semibold text-primary">{formatNumber(Number(credit.monthlyLimit))} ریال</span>}
                />
                <Row label="بدهی جاری"
                  value={<span className="font-semibold text-warning">{formatNumber(Number(credit.currentDebt))} ریال</span>}
                />
                {credit.remainingInst > 0 && (
                  <Row label="اقساط باقی‌مانده" value={`${credit.remainingInst} قسط`} />
                )}
                <Row label="تاریخ ثبت" icon={CalendarDays} value={toJalaliDateTime(credit.createdAt)} />
                {credit.approvedAt && (
                  <Row label="تاریخ تأیید" icon={CalendarDays} value={toJalaliDateTime(credit.approvedAt)} />
                )}
                {credit.reviewNote && (
                  <Row label="یادداشت" icon={StickyNote} value={credit.reviewNote} />
                )}
              </CardContent>
            </Card>

            {/* معرفی‌نامه‌ها */}
            {credit.introductions?.length > 0 && (
              <Card>
                <CardHeader><h3 className="font-semibold">معرفی‌نامه‌ها</h3></CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {credit.introductions.map((intro: any) => (
                      <div key={intro.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                        <span className="text-sm">{intro.referenceNumber ?? intro.id}</span>
                        <Badge variant="outline">{intro.status}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Timeline فرآیند */}
          <div>
            <Card>
              <CardHeader>
                <h3 className="font-semibold flex items-center gap-2">
                  <KeenIcon icon="time" className="text-primary" />
                  مسیر فرآیند
                </h3>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  {timeline.map((step, idx) => {
                    const Icon = step.icon
                    const isLast = idx === timeline.length - 1
                    return (
                      <div key={step.key} className="flex gap-3 relative">
                        {/* خط عمودی */}
                        {!isLast && (
                          <div className={cn(
                            'absolute start-[17px] top-9 bottom-0 w-0.5',
                            lineStyles[step.variant],
                          )} />
                        )}
                        {/* آیکون */}
                        <div className={cn(
                          'shrink-0 size-9 rounded-full border flex items-center justify-center z-10',
                          variantStyles[step.variant],
                        )}>
                          <Icon className="size-4" />
                        </div>
                        {/* محتوا */}
                        <div className={cn('pb-6 flex-1 min-w-0', isLast && 'pb-0')}>
                          <p className="text-sm font-semibold leading-tight">{step.label}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
                          {step.date && (
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                              <CalendarDays className="size-3" />
                              {toJalaliDateTime(step.date)}
                            </p>
                          )}
                          {step.actor && (
                            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                              <User className="size-3" />
                              {step.actor}
                            </p>
                          )}
                          {step.note && (
                            <div className="mt-2 rounded-md bg-muted/40 border border-border px-3 py-2">
                              <p className="text-xs text-muted-foreground">{step.note}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </>
  )
}
