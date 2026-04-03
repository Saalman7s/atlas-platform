import { ExpenseDetail } from '../_components/expense-detail'

export const metadata = { title: 'جزئیات هزینه | اعتبار' }

export default async function ExpenseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ExpenseDetail id={id} />
}
