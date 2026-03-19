import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { CreditStatusBadge, InstallmentStatusBadge } from '../_components/credit-status-badge'
import { creditTypeLabels } from '@/lib/constants/credit'
import { formatNumber, formatDate } from '@/lib/utils/format'
import { Button } from '@/components/ui/button'

export const metadata = { title: 'جزئیات اعتبار | سامانه مدیریت اعتبارات' }

export default async function CreditDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return notFound()

  const { id } = await params

  const credit = await db.credit.findUnique({
    where: { id: id },
    include: {
      personnel: true,
      supplier: { select: { id: true, name: true, category: true, city: true, phone: true } },
      installments: { orderBy: { installmentNumber: 'asc' } },
      createdBy: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true } },
    },
  })

  if (!credit) return notFound()

  if (session.user.role !== 'SUPER_ADMIN' && session.user.organizationId &&
    credit.organizationId !== session.user.organizationId) {
    return notFound()
  }

  function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
    return (
      <div className="flex items-start gap-2 py-2 border-b border-border last:border-0">
        <span className="text-muted-foreground text-sm min-w-36 shrink-0">{label}</span>
        <span className="text-sm font-medium">{value ?? '—'}</span>
      </div>
    )
  }

  const paidCount = credit.installments.filter(i => i.status === 'PAID').length
  const overdueCount = credit.installments.filter(i => i.status === 'OVERDUE').length

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/credits" className="text-muted-foreground hover:text-foreground transition-colors">
            <KeenIcon icon="arrow-right" className="text-sm" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold" dir="ltr">{credit.creditNumber}</h1>
              <CreditStatusBadge status={credit.status as string} />
            </div>
            <p className="text-muted-foreground text-sm mt-1">
              {creditTypeLabels[credit.creditType as string] ?? credit.creditType}
            </p>
          </div>
        </div>
        {credit.status === 'PENDING' && (
          <Link href={`/dashboard/credits/${id}/edit`}>
            <Button variant="outline" size="sm">
              <KeenIcon icon="pencil" className="me-2 text-sm" />
              ویرایش
            </Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* اطلاعات اعتبار */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <KeenIcon icon="wallet" className="text-primary text-sm" />
            اطلاعات اعتبار
          </h3>
          <InfoRow label="مبلغ کل" value={<span dir="ltr">{formatNumber(credit.totalAmount.toString())} ریال</span>} />
          <InfoRow label="مبلغ مصرفی" value={<span dir="ltr">{formatNumber(credit.usedAmount.toString())} ریال</span>} />
          <InfoRow label="مانده" value={<span dir="ltr">{formatNumber(credit.remainingAmount.toString())} ریال</span>} />
          <InfoRow label="تعداد اقساط" value={`${credit.installmentCount} قسط`} />
          <InfoRow label="مبلغ هر قسط" value={<span dir="ltr">{formatNumber(credit.installmentAmount.toString())} ریال</span>} />
          <InfoRow label="نرخ سود" value={`${credit.interestRate}٪`} />
          <InfoRow label="جمع پرداخت" value={<span dir="ltr">{formatNumber(credit.totalPayment.toString())} ریال</span>} />
          <InfoRow label="تاریخ شروع" value={<span dir="ltr">{credit.startDate}</span>} />
          <InfoRow label="تاریخ پایان" value={<span dir="ltr">{credit.endDate ?? '—'}</span>} />
        </div>

        {/* اطلاعات پرسنل */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <KeenIcon icon="profile-user" className="text-primary text-sm" />
            پرسنل
          </h3>
          {credit.personnel && (
            <>
              <div className="flex items-center gap-3 mb-4 pb-3 border-b border-border">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg font-bold">
                  {credit.personnel.firstName[0]}{credit.personnel.lastName[0]}
                </div>
                <div>
                  <p className="font-semibold">{credit.personnel.firstName} {credit.personnel.lastName}</p>
                  <p className="text-xs text-muted-foreground">{credit.personnel.personnelCode}</p>
                </div>
              </div>
              <InfoRow label="کد ملی" value={credit.personnel.nationalCode} />
              <InfoRow label="موبایل" value={<span dir="ltr">{credit.personnel.mobile}</span>} />
              <InfoRow label="واحد" value={credit.personnel.department} />
              <InfoRow label="سمت" value={credit.personnel.position} />
            </>
          )}
        </div>

        {/* فروشگاه */}
        {credit.supplier && (
          <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <KeenIcon icon="shop" className="text-primary text-sm" />
              فروشگاه
            </h3>
            <InfoRow label="نام" value={credit.supplier.name} />
            <InfoRow label="دسته‌بندی" value={credit.supplier.category} />
            <InfoRow label="شهر" value={credit.supplier.city} />
            <InfoRow label="تلفن" value={credit.supplier.phone ? <span dir="ltr">{credit.supplier.phone}</span> : null} />
          </div>
        )}

        {/* سابقه */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <KeenIcon icon="time" className="text-primary text-sm" />
            سابقه
          </h3>
          <InfoRow label="ثبت‌کننده" value={credit.createdBy?.name} />
          <InfoRow label="تاریخ ثبت" value={formatDate(credit.createdAt.toISOString())} />
          <InfoRow label="تأییدکننده" value={credit.approvedBy?.name} />
          <InfoRow label="تاریخ تأیید" value={credit.approvedAt ? formatDate(credit.approvedAt.toISOString()) : null} />
          {credit.rejectionReason && (
            <InfoRow label="دلیل رد" value={<span className="text-destructive">{credit.rejectionReason}</span>} />
          )}
          {credit.description && <InfoRow label="توضیحات" value={credit.description} />}
        </div>
      </div>

      {/* جدول اقساط */}
      <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <KeenIcon icon="chart-line" className="text-primary text-sm" />
            جدول اقساط
          </h3>
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span>پرداخت شده: <strong className="text-success">{paidCount}</strong></span>
            <span>باقیمانده: <strong className="text-warning">{credit.installmentCount - paidCount - overdueCount}</strong></span>
            {overdueCount > 0 && <span>معوق: <strong className="text-destructive">{overdueCount}</strong></span>}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">#</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">سررسید</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">اصل (ریال)</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">سود (ریال)</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">مبلغ قسط</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">مانده</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {credit.installments.map(inst => (
                <tr key={inst.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 text-muted-foreground">{inst.installmentNumber}</td>
                  <td className="px-4 py-3 font-mono text-xs" dir="ltr">{inst.dueDate}</td>
                  <td className="px-4 py-3 text-xs">{formatNumber(inst.principalAmount.toString())}</td>
                  <td className="px-4 py-3 text-xs text-warning">{formatNumber(inst.interestAmount.toString())}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{formatNumber(inst.amount.toString())}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatNumber(inst.remainingBalance.toString())}</td>
                  <td className="px-4 py-3">
                    <InstallmentStatusBadge status={inst.status as string} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
