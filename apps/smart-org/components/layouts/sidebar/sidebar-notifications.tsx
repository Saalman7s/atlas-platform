'use client'

// sidebar-notifications.tsx — SMO-M36/F item 3: the bell above the avatar.
//
// Source for the slot: vendor/metronic/metronic-tailwind-react-demos/app/
// components/layouts/demo6/components/sidebar-footer.tsx (a ghost icon button
// next to the user avatar opening `NotificationsSheet`). Badge markup copied
// from apps/etebar/app/dashboard/notifications/_components/notification-bell.tsx.
// Differences (card: «dropdown ی ساده‌ی Metronic»): a `DropdownMenu` with the
// 10 latest instead of the Sheet with tabs — smart-org has no notifications
// page and no mark-as-read route yet, so tabs/«خواندن همه» would be dead ends.
//
// TODO: mark-as-read (PATCH /api/notifications/[id]) and a notifications page —
// until then the badge counts every unread row and opening it marks nothing.
import Link from 'next/link'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  KeenIcon,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@atlas/ui'
import { cn } from '@/lib/utils'
import { relativeTimeFa, toPersianDigits } from '@/app/dashboard/console/strings'

interface BellItem {
  id: string
  title: string
  message: string
  link: string | null
  isRead: boolean
  createdAt: string
}

const LABEL = 'اعلان‌ها'
const EMPTY = 'اعلانی نیست.'
const LOAD_ERROR = 'دریافت اعلان‌ها ناموفق بود.'

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store' })
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: string } | null
  if (!res.ok || !body?.success || body.data === undefined) throw new Error(body?.error ?? LOAD_ERROR)
  return body.data
}

export function SidebarNotifications({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const { data: countData } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => getJson<{ count: number }>('/api/notifications/unread-count'),
    refetchInterval: 60_000,
  })
  // The list is read only when the menu opens (and refreshed on each open).
  const list = useQuery({
    queryKey: ['notifications', 'latest'],
    queryFn: () => getJson<{ items: BellItem[] }>('/api/notifications'),
    enabled: open,
    staleTime: 0,
  })
  const unread = countData?.count ?? 0
  const items = list.data?.items ?? []

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              mode="icon"
              aria-label={unread > 0 ? `${LABEL} (${toPersianDigits(unread)})` : LABEL}
              className={cn('relative', className)}
            >
              <KeenIcon icon="notification-on" className="text-lg" />
              {unread > 0 && (
                <span className="absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[0.625rem] leading-none text-white">
                  {unread > 99 ? '۹۹+' : toPersianDigits(unread)}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="left">{LABEL}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent side="left" align="end" className="w-80">
        <DropdownMenuLabel>{LABEL}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {list.isLoading ? (
          <p className="px-2 py-3 text-xs text-muted-foreground">…</p>
        ) : list.isError ? (
          <p className="px-2 py-3 text-xs text-destructive">{LOAD_ERROR}</p>
        ) : items.length === 0 ? (
          <p className="px-2 py-3 text-xs text-muted-foreground">{EMPTY}</p>
        ) : (
          items.map((n) => {
            const body = (
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className={cn('truncate text-sm', !n.isRead && 'font-semibold')}>{n.title}</span>
                <span className="line-clamp-2 text-xs text-muted-foreground">{n.message}</span>
                <span className="text-[0.6875rem] text-muted-foreground">
                  {relativeTimeFa(new Date(n.createdAt).getTime())}
                </span>
              </div>
            )
            return (
              <DropdownMenuItem key={n.id} asChild={!!n.link} className="items-start gap-2">
                {n.link ? (
                  <Link href={n.link}>
                    {!n.isRead && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />}
                    {body}
                  </Link>
                ) : (
                  <>
                    {!n.isRead && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />}
                    {body}
                  </>
                )}
              </DropdownMenuItem>
            )
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
