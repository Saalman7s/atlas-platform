import { Badge } from '@/components/ui/badge'
import { eventStatusLabels, eventStatusVariants } from '@/lib/constants/event'

export function EventStatusBadge({ status }: { status: string }) {
  return <Badge variant={eventStatusVariants[status] ?? 'secondary'}>{eventStatusLabels[status] ?? status}</Badge>
}
