'use client'

import { Badge } from '@atlas/ui'
import { notificationTypeLabels, notificationPriorityLabels, notificationPriorityVariants } from '@/lib/constants/notification'

export function NotificationTypeBadge({ type }: { type: string }) {
  return <Badge variant="outline">{notificationTypeLabels[type] ?? type}</Badge>
}

export function NotificationPriorityBadge({ priority }: { priority: string }) {
  return <Badge variant={notificationPriorityVariants[priority] ?? 'secondary'}>{notificationPriorityLabels[priority] ?? priority}</Badge>
}
