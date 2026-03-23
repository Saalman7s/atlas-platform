import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { Button } from '@/components/ui/button'
import { ContractStatusBadge, ContractTypeBadge } from '../_components/contract-status-badge'
import { ContractStatusAction } from '../_components/contract-status-action'
import { ContractCreditsTable } from '../_components/contract-credits-table'
import { contractTypeLabels, contractStatusLabels } from '@/lib/constants/contract'
import { formatNumber, formatDate } from '@/lib/utils/format'

export const metadata = { title: 'جزئیات قرارداد | سامانه مدیریت اعتبارات' }

export default async function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return notFound()

  const { id } = await params

  const contract = await db.contract.findUnique({
    where: { id },
    include: {
      supplier: { select: { id: true, name: true, code: true, category: true, city: true, phone: true } },
      createdBy: { select: { id: true, name: true } },
      credits: {
        include: {
          personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      _count: { select: { credits: true } },
    },
  })

  if (!contract) return notFound()

  const totalCreditAmount = contract.credits.reduce(
    (sum, c) => sum + Number(c.totalAmount),
    0
  )
  const remainingAmount = Number(contract.totalAmount) - totalCreditAmount

  const canEdit = contract.status === 'DRAFT' || contract.status === 'ACTIVE'
  const canDelete = contract.status === 'DRAFT' && contract._count.credits === 0

  function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
    return (
      <div className="flex items-start gap-2 py-2 border-b border-border last:border-0">
        <span className="text-muted-foreground text-sm min-w-36 shrink-0">{label}</span>
        <span className="text-sm font-medium">{value ?? '—'}</span>
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/contracts" className="text-muted-foreground hover:text-foreground transition-colors">
            <KeenIcon icon="arrow-right" className="text-sm" />
          </Link>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold" dir="ltr">{contract.contractNumber}</h1>
              <ContractStatusBadge status={contract.status} />
              <ContractTypeBadge type={contract.type} />
            </div>
            <p className="text-muted-foreground text-sm mt-1">{contract.title}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <ContractStatusAction id={id} currentStatus={contract.status} />
          {canEdit && (
            <Link href={`/dashboard/contracts/${id}/edit`}>
              <Button variant="outline" size="sm">
                <KeenIcon icon="pencil" className="me-2 text-sm" />
                ویرایش
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* اطلاعات قرارداد */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <KeenIcon icon="document" className="text-primary text-sm" />
            اطلاعات قرارداد
          </h3>
          <InfoRow label="شماره قرارداد" value={<span dir="ltr">{contract.contractNumber}</span>} />
          <InfoRow label="عنوان" value={contract.title} />
          <InfoRow label="نوع" value={contractTypeLabels[contract.type] ?? contract.type} />
          <InfoRow label="وضعیت" value={contractStatusLabels[contract.status] ?? contract.status} />
          <InfoRow label="مبلغ کل" value={<span dir="ltr">{formatNumber(contract.totalAmount.toString())} ریال</span>} />
          {contract.maxCreditAmount && (
            <InfoRow label="سقف اعتبار" value={<span dir="ltr">{formatNumber(contract.maxCreditAmount.toString())} ریال</span>} />
          )}
          {contract.interestRate != null && (
            <InfoRow label="نرخ سود" value={`${contract.interestRate}٪`} />
          )}
          <InfoRow label="تاریخ شروع" value={<span dir="ltr">{formatDate(contract.startDate.toISOString())}</span>} />
          <InfoRow label="تاریخ پایان" value={<span dir="ltr">{formatDate(contract.endDate.toISOString())}</span>} />
        </div>

        {/* اطلاعات فروشگاه */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <KeenIcon icon="shop" className="text-primary text-sm" />
            فروشگاه طرف قرارداد
          </h3>
          {contract.supplier ? (
            <>
              <InfoRow label="نام" value={contract.supplier.name} />
              <InfoRow label="کد" value={<span dir="ltr">{contract.supplier.code}</span>} />
              <InfoRow label="دسته‌بندی" value={contract.supplier.category} />
              <InfoRow label="شهر" value={contract.supplier.city} />
              {contract.supplier.phone && (
                <InfoRow label="تلفن" value={<span dir="ltr">{contract.supplier.phone}</span>} />
              )}
              <div className="mt-3">
                <Link href={`/dashboard/suppliers/${contract.supplier.id}`} className="text-primary text-xs hover:underline">
                  مشاهده پروفایل فروشگاه ←
                </Link>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">فروشگاهی مرتبط نیست</p>
          )}
        </div>

        {/* خلاصه مالی */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <KeenIcon icon="chart-line" className="text-primary text-sm" />
            خلاصه مالی
          </h3>
          <InfoRow label="مبلغ کل قرارداد" value={<span dir="ltr" className="text-foreground font-semibold">{formatNumber(contract.totalAmount.toString())} ریال</span>} />
          <InfoRow label="اعتبارات تخصیصی" value={<span dir="ltr" className="text-warning">{formatNumber(totalCreditAmount)} ریال</span>} />
          <InfoRow
            label="مانده تخصیص"
            value={
              <span dir="ltr" className={remainingAmount >= 0 ? 'text-success' : 'text-destructive'}>
                {formatNumber(remainingAmount)} ریال
              </span>
            }
          />
          <InfoRow label="تعداد اعتبارات" value={`${contract._count.credits} مورد`} />
        </div>

        {/* سابقه */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <KeenIcon icon="time" className="text-primary text-sm" />
            سابقه ثبت
          </h3>
          <InfoRow label="ثبت‌کننده" value={contract.createdBy?.name} />
          <InfoRow label="تاریخ ثبت" value={formatDate(contract.createdAt.toISOString())} />
          <InfoRow label="آخرین ویرایش" value={formatDate(contract.updatedAt.toISOString())} />
          {contract.description && (
            <div className="mt-3 pt-3 border-t border-border">
              <p className="text-muted-foreground text-xs mb-1">توضیحات</p>
              <p className="text-sm">{contract.description}</p>
            </div>
          )}
          {contract.terms && (
            <div className="mt-3 pt-3 border-t border-border">
              <p className="text-muted-foreground text-xs mb-1">شرایط قرارداد</p>
              <p className="text-sm">{contract.terms}</p>
            </div>
          )}
        </div>
      </div>

      {/* اعتبارات مرتبط */}
      <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <KeenIcon icon="wallet" className="text-primary text-sm" />
            اعتبارات مرتبط
            <span className="text-xs text-muted-foreground bg-muted rounded px-2 py-0.5">{contract._count.credits}</span>
          </h3>
          <Link href={`/dashboard/credits/new?contractId=${id}`}>
            <Button variant="outline" size="sm">
              <KeenIcon icon="plus" className="me-2 text-sm" />
              تخصیص اعتبار
            </Button>
          </Link>
        </div>
        <ContractCreditsTable credits={contract.credits as any} contractId={id} />
      </div>
    </div>
  )
}
