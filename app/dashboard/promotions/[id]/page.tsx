import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { promotionStatusLabels, promotionStatusVariants, promotionTypeLabels, promotionChannelLabels } from '@/lib/constants/promotion'
import { PromotionExpensesTable } from '../_components/promotion-expenses-table'
import { formatNumber } from '@/lib/utils/format'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const promo = await db.promotion.findUnique({ where: { id }, select: { title: true } })
  return { title: `${promo?.title ?? 'تبلیغ'} | سامانه مدیریت اعتبارات` }
}

export default async function PromotionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/auth/login')

  const { id } = await params
  const promo = await db.promotion.findUnique({
    where: { id },
    include: {
      expenses: {
        orderBy: { createdAt: 'desc' },
        include: { createdBy: { select: { id: true, name: true } } },
      },
      createdBy: { select: { id: true, name: true } },
    },
  })

  if (!promo) notFound()

  const budget = Number(promo.budget)
  const spent = Number(promo.spentAmount)
  const budgetPct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0
  const canEdit = promo.status !== 'COMPLETED' && promo.status !== 'CANCELLED'

  const rows = [
    { label: 'کد تبلیغ', value: promo.code },
    { label: 'نوع', value: promotionTypeLabels[promo.type] ?? promo.type },
    { label: 'کانال', value: promotionChannelLabels[promo.channel] ?? promo.channel },
    { label: 'تاریخ شروع', value: new Date(promo.startDate).toLocaleDateString('fa-IR') },
    { label: 'تاریخ پایان', value: new Date(promo.endDate).toLocaleDateString('fa-IR') },
    { label: 'بودجه (ریال)', value: formatNumber(budget) },
    { label: 'هزینه‌شده (ریال)', value: formatNumber(spent) },
    { label: 'تعداد هزینه‌ها', value: String(promo.expenses.length) },
    { label: 'مخاطب هدف', value: promo.targetAudience ?? '—' },
    { label: 'بازگشت سرمایه مورد انتظار', value: promo.expectedROI ? `${promo.expectedROI}%` : '—' },
    { label: 'بازگشت سرمایه واقعی', value: promo.actualROI ? `${promo.actualROI}%` : '—' },
    { label: 'ایجادکننده', value: promo.createdBy?.name ?? '—' },
    { label: 'توضیحات', value: promo.description ?? '—' },
  ]

  const expenses = promo.expenses.map((e) => ({
    id: e.id,
    title: e.title,
    amount: e.amount.toString(),
    category: e.category,
    status: e.status,
    expenseDate: e.expenseDate.toISOString(),
  }))

  return (
    <div className="container-fluid py-6 px-6 max-w-5xl">
      {/* هدر */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/promotions" className="text-muted-foreground hover:text-foreground transition-colors">
            <KeenIcon icon="arrow-right" className="text-sm" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground">{promo.title}</h1>
              <Badge variant={promotionStatusVariants[promo.status] ?? 'secondary'}>{promotionStatusLabels[promo.status] ?? promo.status}</Badge>
            </div>
            <p className="text-muted-foreground text-sm font-mono">{promo.code}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <Link href={`/dashboard/promotions/${id}/edit`}>
              <Button variant="outline" size="sm"><KeenIcon icon="pencil" className="me-1 text-sm" />ویرایش</Button>
            </Link>
          )}
          <Link href="/dashboard/expenses/new">
            <Button variant="primary" size="sm"><KeenIcon icon="plus" className="me-1" />افزودن هزینه</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* اطلاعات */}
        <div className="lg:col-span-2 card p-6">
          <h2 className="font-semibold mb-4 text-base flex items-center gap-2">
            <KeenIcon icon="information" className="text-primary" />
            اطلاعات تبلیغ
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {rows.map((r) => (
              <div key={r.label} className={r.label === 'توضیحات' ? 'col-span-2' : ''}>
                <dt className="text-xs text-muted-foreground mb-0.5">{r.label}</dt>
                <dd className="text-sm font-medium">{r.value}</dd>
              </div>
            ))}
          </div>
        </div>

        {/* پیشرفت بودجه */}
        <div className="card p-6 space-y-4">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <KeenIcon icon="wallet" className="text-warning" />
            وضعیت بودجه
          </h2>
          <div className="text-center py-4">
            <div className="text-3xl font-bold text-foreground mb-1">{budgetPct}%</div>
            <div className="text-sm text-muted-foreground">مصرف شده</div>
          </div>
          <div className="w-full bg-muted rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${budgetPct >= 90 ? 'bg-destructive' : budgetPct >= 70 ? 'bg-warning' : 'bg-success'}`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>هزینه: {formatNumber(spent)}</span>
            <span>بودجه: {formatNumber(budget)}</span>
          </div>
        </div>
      </div>

      {/* هزینه‌های مرتبط */}
      <div className="card p-6">
        <h2 className="font-semibold mb-4 text-base flex items-center gap-2">
          <KeenIcon icon="receipt-square" className="text-info" />
          هزینه‌های مرتبط
          <Badge variant="outline" className="ms-1">{expenses.length}</Badge>
        </h2>
        <PromotionExpensesTable expenses={expenses} />
      </div>
    </div>
  )
}
