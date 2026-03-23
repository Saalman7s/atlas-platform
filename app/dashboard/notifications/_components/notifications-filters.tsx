'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { NOTIFICATION_PRIORITIES, NOTIFICATION_TYPES, notificationPriorityLabels, notificationTypeLabels } from '@/lib/constants/notification'

function updateParam(
  pathname: string,
  searchParams: URLSearchParams,
  key: string,
  value: string
) {
  const params = new URLSearchParams(searchParams)
  if (!value || value === 'all') params.delete(key)
  else params.set(key, value)
  return `${pathname}?${params.toString()}`
}

export function NotificationsFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const type = searchParams.get('type') ?? 'all'
  const priority = searchParams.get('priority') ?? 'all'
  const status = searchParams.get('status') ?? 'all'
  const range = searchParams.get('range') ?? 'all'

  return (
    <div className="flex flex-col md:flex-row gap-3 flex-wrap">
      <Select value={type} onValueChange={(value) => router.push(updateParam(pathname, new URLSearchParams(searchParams), 'type', value))}>
        <SelectTrigger className="w-full md:w-48"><SelectValue placeholder="نوع" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همه نوع‌ها</SelectItem>
          {NOTIFICATION_TYPES.map((item) => <SelectItem key={item} value={item}>{notificationTypeLabels[item]}</SelectItem>)}
        </SelectContent>
      </Select>

      <Select value={priority} onValueChange={(value) => router.push(updateParam(pathname, new URLSearchParams(searchParams), 'priority', value))}>
        <SelectTrigger className="w-full md:w-44"><SelectValue placeholder="اولویت" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همه اولویت‌ها</SelectItem>
          {NOTIFICATION_PRIORITIES.map((item) => <SelectItem key={item} value={item}>{notificationPriorityLabels[item]}</SelectItem>)}
        </SelectContent>
      </Select>

      <Select value={status} onValueChange={(value) => router.push(updateParam(pathname, new URLSearchParams(searchParams), 'status', value))}>
        <SelectTrigger className="w-full md:w-40"><SelectValue placeholder="وضعیت" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همه وضعیت‌ها</SelectItem>
          <SelectItem value="unread">خوانده‌نشده</SelectItem>
          <SelectItem value="read">خوانده‌شده</SelectItem>
        </SelectContent>
      </Select>

      <Select value={range} onValueChange={(value) => router.push(updateParam(pathname, new URLSearchParams(searchParams), 'range', value))}>
        <SelectTrigger className="w-full md:w-40"><SelectValue placeholder="بازه" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همه</SelectItem>
          <SelectItem value="today">امروز</SelectItem>
          <SelectItem value="week">هفته اخیر</SelectItem>
          <SelectItem value="month">ماه اخیر</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
