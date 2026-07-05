'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Menu, SquareChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toAbsoluteUrl } from '@/lib/helpers'
import { useIsMobile } from '@atlas/ui'
import { useScrollPosition } from '@/hooks/use-scroll-position'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Container } from '@/components/common/container'
import { HeaderBreadcrumb } from './header-breadcrumb'
import { HeaderOrganizationSwitcher } from './header-organization-switcher'
import { HeaderUserMenu } from './header-user-menu'
import { NotificationBell } from '@/app/dashboard/notifications/_components/notification-bell'
import { SidebarMenu } from '../sidebar/sidebar-menu'

export function Header() {
  const [isSidebarSheetOpen, setIsSidebarSheetOpen] = useState(false)
  const [isMegaMenuSheetOpen, setIsMegaMenuSheetOpen] = useState(false)
  const pathname = usePathname()
  const mobileMode = useIsMobile()
  const scrollPosition = useScrollPosition()
  const headerSticky = scrollPosition > 0

  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsSidebarSheetOpen(false)
    setIsMegaMenuSheetOpen(false)
  }

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border'
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        {/* Mobile: logo + sidebar toggle — سمت راست (start) در RTL */}
        <div className="flex gap-1 lg:hidden items-center gap-2.5 order-first">
          <Link href="/dashboard" className="shrink-0">
            <img
              src={toAbsoluteUrl('/media/app/tavonigas.png')}
              className="h-[25px] w-full"
              alt="mini-logo"
            />
          </Link>
          <div className="flex items-center">
            {mobileMode && (
              <Sheet open={isSidebarSheetOpen} onOpenChange={setIsSidebarSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" mode="icon">
                    <Menu className="text-muted-foreground/70" />
                  </Button>
                </SheetTrigger>
                <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
                  <SheetHeader className="p-0 space-y-0" />
                  <SheetBody className="p-0 overflow-y-auto">
                    <SidebarMenu />
                  </SheetBody>
                </SheetContent>
              </Sheet>
            )}
            {mobileMode && (
              <Sheet open={isMegaMenuSheetOpen} onOpenChange={setIsMegaMenuSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" mode="icon">
                    <SquareChevronRight className="text-muted-foreground/70 rotate-180" />
                  </Button>
                </SheetTrigger>
                <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
                  <SheetHeader className="p-0 space-y-0" />
                  <SheetBody className="p-0 overflow-y-auto">
                    <HeaderBreadcrumb />
                  </SheetBody>
                </SheetContent>
              </Sheet>
            )}
          </div>
        </div>

        {/* Desktop: breadcrumb — سمت راست (start) */}
        <div className="hidden lg:flex items-center order-first">
          <HeaderBreadcrumb />
        </div>

        {/* Actions: bell + user — سمت چپ (end) */}
        <div className="flex items-center gap-3 me-auto lg:me-0 lg:ms-auto">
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
