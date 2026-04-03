import { Badge } from '@/components/ui/badge'
import { expenseStatusLabels, expenseStatusVariants, expenseCategoryLabels, expenseCategoryVariants } from '@/lib/constants/expense'

export function ExpenseStatusBadge({ status }: { status: string }) {
  return <Badge variant={expenseStatusVariants[status] ?? 'secondary'}>{expenseStatusLabels[status] ?? status}</Badge>
}

export function ExpenseCategoryBadge({ category }: { category: string }) {
  return <Badge variant={expenseCategoryVariants[category] ?? 'secondary'}>{expenseCategoryLabels[category] ?? category}</Badge>
}
