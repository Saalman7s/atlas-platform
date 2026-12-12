// Source: apps/mizban/app/dashboard/events/_components/event-status-badge.tsx
import { Badge } from '@atlas/ui'
import { personStatusLabels, personStatusVariants } from '@/bonyad/lib/hosting/constants/person'

export function PersonStatusBadge({ status }: { status: string }) {
  return <Badge variant={personStatusVariants[status] ?? 'secondary'}>{personStatusLabels[status] ?? status}</Badge>
}
