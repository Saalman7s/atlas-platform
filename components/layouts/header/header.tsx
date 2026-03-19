'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/hooks/use-mobile'
import { useScrollPosition } from '@/hooks/use-scroll-position'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetBody,
} from '@/components/ui/sheet'
import { Container } from '@/components/common/container'
import { HeaderBreadcrumb } from './header-breadcrumb'
import { HeaderUserMenu } from './header-user-menu'
import { SidebarMenu } from '../sidebar/sidebar-menu'

export function Header() {
  const [isSidebarSheetOpen, setIsSidebarSheetOpen] = useState(false)
  const pathname = usePathname()
  const isMobile = useIsMobile()
  const scrollPosition = useScrollPosition()
  const isSticky = scrollPosition > 0

  useEffect(() => {
    setIsSidebarSheetOpen(false)
  }, [pathname])

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 end-0 flex items-stretch shrink-0 border-b border-transparent bg-background pe-[var(--removed-body-scroll-bar-size,0px)]',
        isSticky && 'border-b border-border shadow-sm'
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        {/* Mobile: Logo + Hamburger */}
        <div className="flex items-center gap-2 lg:hidden">
          {isMobile && (
            <Sheet open={isSidebarSheetOpen} onOpenChange={setIsSidebarSheetOpen}>
              <Button
                variant="ghost"
                mode="icon"
                onClick={() => setIsSidebarSheetOpen(true)}
                aria-label="باز کردن منو"
              >
                <Menu className="text-muted-foreground/70" />
              </Button>
              <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
                <SheetHeader className="p-0 space-y-0">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                    <div className="flex items-center justify-center size-7 rounded-md bg-primary text-primary-foreground font-bold text-xs">
                      ا
                    </div>
                    <span className="text-sm font-semibold">سامانه اعتبارات</span>
                  </div>
                </SheetHeader>
                <SheetBody className="p-0 overflow-y-auto">
                  <SidebarMenu />
                </SheetBody>
              </SheetContent>
            </Sheet>
          )}
        </div>

        {/* Breadcrumb — desktop */}
        <div className="hidden lg:flex items-center">
          <HeaderBreadcrumb />
        </div>

        {/* Topbar actions */}
        <div className="flex items-center gap-2 ms-auto">
          <HeaderUserMenu />
        </div>
      </Container>
    </header>
  )
}
