'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, Calendar, Settings, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { notificationPriorityDots, notificationTypeIcons } from '@/lib/constants/notification'
import { formatRelativeTime } from '@/lib/utils/format'
import { KeenIcon } from '@/components/ui/keenicons'
import { useMarkNotificationRead, useNotificationList, useReadAllNotifications, useUnreadNotificationCount } from '@/hooks/use-notifications'

interface BellItem {
  id: string
  type: string
  title: string
  message: string
  priority: string
  isRead: boolean
  link: string | null
  createdAt: string
}

export function NotificationBell({ trigger }: { trigger?: ReactNode }) {
  const router = useRouter()
  const { data: countData } = useUnreadNotificationCount()
  const { data } = useNotificationList({ page: 1, limit: 12, status: 'all', range: 'all' })
  const read = useMarkNotificationRead()
  const readAll = useReadAllNotifications()
  const unreadCount = countData?.data?.count ?? 0
  const items: BellItem[] = data?.data?.items ?? []
  const unreadItems = items.filter((item) => !item.isRead)
  const readItems = items.filter((item) => item.isRead)

  const handleOpen = async (item: BellItem) => {
    if (!item.isRead) await read.mutateAsync(item.id)
    if (item.link) router.push(item.link)
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" mode="icon" className="relative" aria-label="اعلان‌ها">
            <Bell className="size-4" />
            {unreadCount > 0 ? (
              <span className="absolute -top-0.5 -end-0.5 min-w-5 h-5 rounded-full bg-destructive text-white text-[10px] flex items-center justify-center px-1">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            ) : null}
          </Button>
        )}
      </SheetTrigger>
      <SheetContent className="p-0 gap-0 sm:w-[500px] sm:max-w-none inset-5 start-auto h-auto rounded-lg sm:max-w-none [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="mb-0">
          <SheetTitle className="p-3">اعلان‌ها</SheetTitle>
        </SheetHeader>
        <SheetBody className="p-0">
          <ScrollArea className="h-[calc(100vh-10.5rem)]">
            <Tabs defaultValue="all" className="w-full relative">
              <TabsList variant="line" className="w-full px-5 mb-5">
                <TabsTrigger value="all">همه</TabsTrigger>
                <TabsTrigger value="unread" className="relative">
                  خوانده‌نشده
                  {unreadCount > 0 ? (
                    <div className="w-1.5 h-1.5 rounded-full bg-destructive absolute top-1 -end-1" />
                  ) : null}
                </TabsTrigger>
                <TabsTrigger value="read">خوانده‌شده</TabsTrigger>
                <div className="grow flex items-center justify-end">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" mode="icon" className="mb-1">
                        <Settings className="size-4.5!" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-44" side="bottom" align="end">
                      <DropdownMenuItem onClick={() => readAll.mutate()} disabled={readAll.isPending}>
                        <Bell className="size-4" />
                        <span>خواندن همه</span>
                      </DropdownMenuItem>
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                          <Shield className="size-4" />
                          <span>تنظیمات اعلان</span>
                        </DropdownMenuSubTrigger>
                        <DropdownMenuPortal>
                          <DropdownMenuSubContent className="w-44">
                            <DropdownMenuItem asChild>
                              <Link href="/dashboard/settings">تنظیمات سامانه</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href="/dashboard/notifications">مدیریت اعلان‌ها</Link>
                            </DropdownMenuItem>
                          </DropdownMenuSubContent>
                        </DropdownMenuPortal>
                      </DropdownMenuSub>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/dashboard/notifications">
                          <Calendar className="size-4" />
                          <span>مشاهده همه</span>
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TabsList>

              <TabsContent value="all" className="mt-0">
                <NotificationList items={items} onOpen={handleOpen} />
              </TabsContent>
              <TabsContent value="unread" className="mt-0">
                <NotificationList items={unreadItems} onOpen={handleOpen} emptyText="اعلان خوانده‌نشده‌ای وجود ندارد" />
              </TabsContent>
              <TabsContent value="read" className="mt-0">
                <NotificationList items={readItems} onOpen={handleOpen} emptyText="اعلان خوانده‌شده‌ای وجود ندارد" />
              </TabsContent>
            </Tabs>
          </ScrollArea>
        </SheetBody>
        <SheetFooter className="border-t border-border px-5 py-3">
          <Link href="/dashboard/notifications" className="w-full">
            <Button variant="outline" className="w-full">مشاهده همه اعلان‌ها</Button>
          </Link>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function NotificationList({
  items,
  onOpen,
  emptyText = 'اعلانی موجود نیست',
}: {
  items: BellItem[]
  onOpen: (item: BellItem) => Promise<void>
  emptyText?: string
}) {
  if (items.length === 0) {
    return <div className="py-10 text-center text-sm text-muted-foreground">{emptyText}</div>
  }

  return (
    <div className="flex flex-col gap-5">
      {items.map((item, index) => (
        <div key={item.id}>
          <button
            type="button"
            onClick={() => void onOpen(item)}
            className="w-full px-5 text-start"
          >
            <div className="flex items-start gap-4">
              <div className="flex items-center justify-center size-10 rounded-xl bg-primary/10 shrink-0">
                <KeenIcon icon={notificationTypeIcons[item.type] ?? 'notification-bing'} className="text-primary text-base" />
              </div>
              <div className="min-w-0 grow">
                <div className="flex items-center justify-between gap-3">
                  <p className={`text-sm truncate ${item.isRead ? 'text-muted-foreground' : 'font-semibold text-foreground'}`}>
                    {item.title}
                  </p>
                  <span className={`size-2 rounded-full shrink-0 ${notificationPriorityDots[item.priority] ?? 'bg-primary'}`} />
                </div>
                <p className="text-2sm text-muted-foreground mt-1 line-clamp-2">{item.message}</p>
                <div className="flex items-center justify-between gap-2 mt-2">
                  <span className="text-xs text-muted-foreground">{formatRelativeTime(item.createdAt)}</span>
                  {!item.isRead ? <span className="text-xs text-primary">جدید</span> : null}
                </div>
              </div>
            </div>
          </button>
          {index < items.length - 1 ? <div className="border-b border-b-border mt-5" /> : null}
        </div>
      ))}
    </div>
  )
}
