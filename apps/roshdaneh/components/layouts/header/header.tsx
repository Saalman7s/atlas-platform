// Source: apps/etebar/components/layouts/header/header.tsx
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, SquareChevronRight } from 'lucide-react'
import { signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { useIsMobile, HeaderBreadcrumb, HeaderUserMenu } from '@atlas/ui'
import { useScrollPosition } from '@/hooks/use-scroll-position'
import { useMenu } from '@/hooks/use-menu'
import { sidebarMenu, MenuItem } from '@/config/mizban/menu'
import { Button, Sheet, SheetContent, SheetHeader, SheetBody, SheetTrigger, Container } from '@atlas/ui'
import { ActiveEventBadge } from './active-event-badge'
import { SidebarMenu } from '../sidebar/sidebar-menu'
import { useCurrentUser } from '@/hooks/use-current-user'

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  RECEPTION: 'پذیرش',
  GATE: 'تردد',
  DEPOSIT: 'امانات',
}

export function Header() {
  const [isSidebarSheetOpen, setIsSidebarSheetOpen] = useState(false)
  const [isMegaMenuSheetOpen, setIsMegaMenuSheetOpen] = useState(false)
  const pathname = usePathname()
  const mobileMode = useIsMobile()
  const scrollPosition = useScrollPosition()
  const headerSticky = scrollPosition > 0
  const { getBreadcrumb } = useMenu(pathname)
  const { user } = useCurrentUser()

  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsSidebarSheetOpen(false)
    setIsMegaMenuSheetOpen(false)
  }

  const breadcrumbItems = useMemo(
    () => getBreadcrumb(sidebarMenu) as MenuItem[],
    [getBreadcrumb],
  )

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border'
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        <div className="flex gap-1 lg:hidden items-center gap-2.5 order-first">
          <Link href="/dashboard/roshdaneh/mizban" className="shrink-0 font-bold text-foreground">
            میزبان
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
                    <HeaderBreadcrumb items={breadcrumbItems} />
                  </SheetBody>
                </SheetContent>
              </Sheet>
            )}
          </div>
        </div>

        <div className="hidden lg:flex items-center order-first">
          <HeaderBreadcrumb items={breadcrumbItems} />
        </div>

        <div className="flex items-center gap-3 me-auto lg:me-0 lg:ms-auto">
          <ActiveEventBadge />
          {/* TODO: HeaderOrganizationSwitcher — سوییچ مستأجر برای SUPERADMIN، در F4-1 اضافه شود */}
          {/* TODO: NotificationBell — در mizban MVP ماژول اعلان‌ها وجود ندارد */}
          <HeaderUserMenu
            user={{
              name: user?.name,
              subtitle: (user as { username?: string } | undefined)?.username,
              roleLabel: ROLE_LABELS[user?.role ?? ''] ?? user?.role,
            }}
            onSignOut={() => signOut({ callbackUrl: '/login' })}
          />
        </div>
      </Container>
    </header>
  )
}
