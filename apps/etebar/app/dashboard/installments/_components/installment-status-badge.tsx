import { Badge } from '@atlas/ui'
import { installmentStatusLabels, installmentStatusVariants } from '@/lib/constants/installment'

export function InstallmentStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={installmentStatusVariants[status] ?? 'secondary'}>
      {installmentStatusLabels[status] ?? status}
    </Badge>
  )
}
