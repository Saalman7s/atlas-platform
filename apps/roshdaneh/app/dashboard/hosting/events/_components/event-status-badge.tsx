import { Badge } from '@atlas/ui'
import { eventStatusLabels, eventStatusVariants } from '@/bonyad/lib/hosting/constants/event'

export function EventStatusBadge({ status }: { status: string }) {
  return <Badge variant={eventStatusVariants[status] ?? 'secondary'}>{eventStatusLabels[status] ?? status}</Badge>
}
