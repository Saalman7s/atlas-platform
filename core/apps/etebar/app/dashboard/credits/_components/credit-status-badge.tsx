import { Badge } from '@/components/ui/badge'
import { creditStatusLabels, creditStatusVariants, installmentStatusLabels, installmentStatusVariants } from '@/lib/constants/credit'

export function CreditStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={creditStatusVariants[status] ?? 'secondary'}>
      {creditStatusLabels[status] ?? status}
    </Badge>
  )
}

export function InstallmentStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={installmentStatusVariants[status] ?? 'secondary'}>
      {installmentStatusLabels[status] ?? status}
    </Badge>
  )
}
