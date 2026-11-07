'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toAbsoluteUrl } from '@/lib/helpers'
import { HeaderBreadcrumb } from '@atlas/ui'
import { useScrollPosition } from '@/hooks/use-scroll-position'
import { useMenu } from '@/hooks/use-menu'
import { sidebarMenu, MenuItem } from '@/config/menu'
import { Button, Container } from '@atlas/ui'
import { HeaderOrganizationSwitcher } from './header-organization-switcher'
import { HeaderUserMenu } from './header-user-menu'
import { NotificationBell } from '@/app/dashboard/notifications/_components/notification-bell'

const SYSTEM_NAME = 'اعتبار'

const EXTRA_BREADCRUMB_SEGMENTS: Record<string, string> = {
  '/dashboard/my-shares/transactions': 'تراکنش‌ها',
}

export function Header() {
  const pathname = usePathname()
  const scrollPosition = useScrollPosition()
  const headerSticky = scrollPosition > 0
  const { getBreadcrumb } = useMenu(pathname)

  const breadcrumbItems = useMemo(() => {
    const base: MenuItem[] = [{ title: SYSTEM_NAME }, ...getBreadcrumb(sidebarMenu)]
    const extra = EXTRA_BREADCRUMB_SEGMENTS[pathname]
    return extra ? [...base, { title: extra }] : base
  }, [getBreadcrumb, pathname])

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border'
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        <div className="flex gap-1 lg:hidden items-center gap-2.5 order-first">
          <Link href="/dashboard" className="shrink-0">
            <img
              src={toAbsoluteUrl('/media/app/tavonigas.png')}
              className="h-[25px] w-full"
              alt="mini-logo"
            />
          </Link>
        </div>

        <div className="hidden lg:flex items-center order-first">
          <HeaderBreadcrumb items={breadcrumbItems} />
        </div>

        <div className="flex items-center gap-3 ms-auto">
          <HeaderOrganizationSwitcher />
          <NotificationBell
            trigger={
              <Button
                variant="ghost"
                mode="icon"
                shape="circle"
                className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary relative"
                aria-label="اعلان‌ها"
              >
                <Bell className="size-4.5!" />
              </Button>
            }
          />
          <HeaderUserMenu />
        </div>
      </Container>
    </header>
  )
}
