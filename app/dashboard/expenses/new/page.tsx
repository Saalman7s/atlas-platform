import Link from 'next/link'
import { KeenIcon } from '@/components/ui/keenicons'
import { ExpenseForm } from '../_components/expense-form'

export const metadata = { title: 'هزینه جدید | سامانه مدیریت اعتبارات' }

export default function NewExpensePage() {
  return (
    <div className="container-fluid py-6 px-6 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/expenses" className="text-muted-foreground hover:text-foreground transition-colors">
          <KeenIcon icon="arrow-right" className="text-sm" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">هزینه جدید</h1>
          <p className="text-muted-foreground text-sm mt-1">ثبت هزینه جدید سازمان</p>
        </div>
      </div>
      <ExpenseForm />
    </div>
  )
}
