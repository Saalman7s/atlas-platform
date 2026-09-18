'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import { signOut, useSession } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { useIsMobile, Button, Sheet, SheetContent, SheetHeader, SheetBody, SheetTrigger, Container, HeaderUserMenu, HeaderBreadcrumb } from '@atlas/ui'
import { useScrollPosition } from '@/hooks/use-scroll-position'
import { useMenu } from '@/hooks/use-menu'
import { sidebarMenu } from '@/config/menu'
import { SidebarMenu } from '../sidebar/sidebar-menu'

const SYSTEM_NAME = 'کالاپیکس'

export function Header() {
  const [isSidebarSheetOpen, setIsSidebarSheetOpen] = useState(false)
  const pathname = usePathname()
  const mobileMode = useIsMobile()
  const scrollPosition = useScrollPosition()
  const headerSticky = scrollPosition > 0
  const { getBreadcrumb } = useMenu(pathname)
  const { data: session } = useSession()

  const breadcrumbItems = useMemo(() => {
    const base = [{ title: SYSTEM_NAME }, ...getBreadcrumb(sidebarMenu)]
    return base
  }, [getBreadcrumb])

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border',
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        <div className="flex gap-1 lg:hidden items-center gap-2.5 order-first">
          <Link href="/dashboard" className="shrink-0 font-bold text-foreground">
            کالاپیکس
          </Link>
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
        </div>

        <div className="hidden lg:flex items-center order-first">
          <HeaderBreadcrumb items={breadcrumbItems} />
        </div>

        <div className="flex items-center gap-3 me-auto lg:me-0 lg:ms-auto">
          <HeaderUserMenu
            user={{
              name: session?.user?.name,
              subtitle: session?.user?.email,
            }}
            onSignOut={() => signOut({ callbackUrl: '/login' })}
          />
        </div>
      </Container>
    </header>
  )
}
