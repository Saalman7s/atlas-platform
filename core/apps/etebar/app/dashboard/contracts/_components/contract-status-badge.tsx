import { Badge } from '@/components/ui/badge'
import { contractStatusLabels, contractStatusVariants, contractTypeLabels, contractTypeVariants } from '@/lib/constants/contract'

export function ContractStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={contractStatusVariants[status] ?? 'secondary'}>
      {contractStatusLabels[status] ?? status}
    </Badge>
  )
}

export function ContractTypeBadge({ type }: { type: string }) {
  return (
    <Badge variant={contractTypeVariants[type] ?? 'secondary'}>
      {contractTypeLabels[type] ?? type}
    </Badge>
  )
}
