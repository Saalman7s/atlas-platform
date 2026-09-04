// فاز ۱۷ گام ۲ — هزینه‌ها و سرشکن روی بهای تمام‌شده.
//
// ⚠️ تلهٔ ۶-۸ سند: دادهٔ مالی، فقط ADMIN/SUPER_ADMIN — گیت سمت سرور، نه فقط منو.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { ExpenseList } from './components/expense-list'
import { ExpensesToolbar } from './components/expenses-toolbar'

export const metadata = { title: 'هزینه‌ها | بازار' }

export default async function ExpensesPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <ExpensesToolbar />
      <ExpenseList />
    </Container>
  )
}
