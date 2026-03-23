import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { expenseStatusLabels, expenseStatusVariants, expenseCategoryLabels } from '@/lib/constants/expense'
import { formatNumber } from '@/lib/utils/format'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const expense = await db.expense.findUnique({ where: { id }, select: { title: true } })
  return { title: `${expense?.title ?? 'هزینه'} | سامانه مدیریت اعتبارات` }
}

export default async function ExpenseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/auth/login')

  const { id } = await params
  const expense = await db.expense.findUnique({
    where: { id },
    include: {
      promotion: { select: { id: true, title: true, code: true } },
      supplier: { select: { id: true, name: true, code: true } },
      contract: { select: { id: true, title: true, contractNumber: true } },
      createdBy: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true } },
    },
  })

  if (!expense) notFound()

  const rows = [
    { label: 'مبلغ (ریال)', value: formatNumber(Number(expense.amount)) },
    { label: 'دسته‌بندی', value: expenseCategoryLabels[expense.category] ?? expense.category },
    { label: 'تاریخ هزینه', value: new Date(expense.expenseDate).toLocaleDateString('fa-IR') },
    { label: 'شماره رسید', value: expense.receiptNumber ?? '—' },
    { label: 'تبلیغ مرتبط', value: expense.promotion ? `${expense.promotion.code} — ${expense.promotion.title}` : '—' },
    { label: 'تأمین‌کننده', value: expense.supplier ? expense.supplier.name : '—' },
    { label: 'قرارداد مرتبط', value: expense.contract ? `${expense.contract.contractNumber} — ${expense.contract.title}` : '—' },
    { label: 'ایجادکننده', value: expense.createdBy?.name ?? '—' },
    { label: 'تأییدکننده', value: expense.approvedBy?.name ?? '—' },
    { label: 'تاریخ تأیید', value: expense.approvedAt ? new Date(expense.approvedAt).toLocaleDateString('fa-IR') : '—' },
    { label: 'توضیحات', value: expense.description ?? '—' },
  ]

  return (
    <div className="container-fluid py-6 px-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/expenses" className="text-muted-foreground hover:text-foreground transition-colors">
            <KeenIcon icon="arrow-right" className="text-sm" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground">{expense.title}</h1>
              <Badge variant={expenseStatusVariants[expense.status] ?? 'secondary'}>
                {expenseStatusLabels[expense.status] ?? expense.status}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">{formatNumber(Number(expense.amount))} ریال</p>
          </div>
        </div>
        {expense.status === 'PENDING' && (
          <Link href={`/dashboard/expenses/${id}/edit`}>
            <Button variant="outline" size="sm"><KeenIcon icon="pencil" className="me-1 text-sm" />ویرایش</Button>
          </Link>
        )}
      </div>

      <div className="card p-6">
        <h2 className="font-semibold mb-5 text-base flex items-center gap-2">
          <KeenIcon icon="receipt-square" className="text-warning" />
          جزئیات هزینه
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
          {rows.map((r) => (
            <div key={r.label} className={r.label === 'توضیحات' ? 'col-span-2 md:col-span-3' : ''}>
              <dt className="text-xs text-muted-foreground mb-0.5">{r.label}</dt>
              <dd className="text-sm font-medium">{r.value}</dd>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
