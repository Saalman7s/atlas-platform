import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { KeenIcon } from '@/components/ui/keenicons'
import { ExpenseForm } from '../../_components/expense-form'

export const metadata = { title: 'ویرایش هزینه | سامانه مدیریت اعتبارات' }

export default async function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/auth/login')

  const { id } = await params
  const expense = await db.expense.findUnique({ where: { id } })
  if (!expense) notFound()

  if (expense.status !== 'PENDING') redirect('/dashboard/expenses')

  const initialData = {
    id: expense.id,
    status: expense.status,
    title: expense.title,
    amount: Number(expense.amount),
    category: expense.category as any,
    expenseDate: expense.expenseDate.toISOString().split('T')[0],
    description: expense.description ?? '',
    receiptNumber: expense.receiptNumber ?? '',
    promotionId: expense.promotionId ?? '',
    supplierId: expense.supplierId ?? '',
    contractId: expense.contractId ?? '',
  }

  return (
    <div className="container-fluid py-6 px-6 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href={`/dashboard/expenses/${id}`} className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">ویرایش هزینه</h1>
          <p className="text-muted-foreground text-sm mt-1">{expense.title}</p>
        </div>
      </div>
      <ExpenseForm initialData={initialData} isEdit />
    </div>
  )
}
