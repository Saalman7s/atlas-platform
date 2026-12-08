'use client'

import Link from 'next/link'
import { Badge } from '@atlas/ui'
import { useActiveEvent } from '@/hooks/use-events'
import { useCurrentUser } from '@/hooks/use-current-user'

export function ActiveEventBadge() {
  const { user } = useCurrentUser()
  const { data, isLoading } = useActiveEvent()
  const event = data?.data as { id: string; name: string } | null | undefined

  if (!user?.tenantId) return null
  if (isLoading) return null

  if (!event) {
    return (
      <Link href="/dashboard/roshdaneh/mizban/events">
        <Badge variant="outline" className="hidden sm:inline-flex">بدون دوره‌ی فعال</Badge>
      </Link>
    )
  }

  return (
    <Link href="/dashboard/roshdaneh/mizban/events">
      <Badge variant="success" className="hidden sm:inline-flex">دوره‌ی فعال: {event.name}</Badge>
    </Link>
  )
}
