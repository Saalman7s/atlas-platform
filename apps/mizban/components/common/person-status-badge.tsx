// Source: apps/mizban/app/dashboard/events/_components/event-status-badge.tsx
import { Badge } from '@/components/ui/badge'
import { personStatusLabels, personStatusVariants } from '@/lib/constants/person'

export function PersonStatusBadge({ status }: { status: string }) {
  return <Badge variant={personStatusVariants[status] ?? 'secondary'}>{personStatusLabels[status] ?? status}</Badge>
}
