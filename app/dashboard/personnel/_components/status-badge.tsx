import { Badge } from '@/components/ui/badge'
import { personnelStatusLabels, personnelStatusVariants } from '@/lib/constants/personnel'

export function StatusBadge({ status }: { status: string }) {
  const label = personnelStatusLabels[status] ?? status
  const variant = personnelStatusVariants[status] ?? 'secondary'
  return <Badge variant={variant}>{label}</Badge>
}
