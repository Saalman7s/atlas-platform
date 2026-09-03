// Source: apps/mizban/components/layouts/header/header.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOut, Menu, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { signOut, useSession } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { useIsMobile, Button, Sheet, SheetContent, SheetHeader, SheetBody, SheetTrigger, Container } from '@atlas/ui'
import { useScrollPosition } from '@/hooks/use-scroll-position'
import { useMenu } from '@/hooks/use-menu'
import { useStats } from '@/hooks/use-stats'
import { sidebarMenu } from '@/config/menu'
import { SidebarMenu } from '../sidebar/sidebar-menu'

export function Header() {
  const [isSidebarSheetOpen, setIsSidebarSheetOpen] = useState(false)
  const pathname = usePathname()
  const mobileMode = useIsMobile()
  const scrollPosition = useScrollPosition()
  const headerSticky = scrollPosition > 0
  const { theme, setTheme } = useTheme()
  const { getCurrentItem } = useMenu(pathname)
  const { data: stats } = useStats()
  const { data: session } = useSession()

  const pageTitle = getCurrentItem(sidebarMenu)?.title ?? 'کالاپیکس'
  const activeSite = stats?.sites?.[0]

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

        <div className="hidden lg:flex items-center order-first gap-2">
          <span className="text-sm lg:text-base font-semibold text-mono">{pageTitle}</span>
          {activeSite && (
            <span className="text-xs text-muted-foreground border-s border-border ps-2">
              سایت فعال: {activeSite.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 me-auto lg:me-0 lg:ms-auto">
          <Button
            variant="ghost"
            mode="icon"
            aria-label="تغییر حالت نمایش"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun className="size-4.5!" /> : <Moon className="size-4.5!" />}
          </Button>
          {session?.user && (
            <>
              <span className="hidden lg:inline text-xs text-muted-foreground">{session.user.name}</span>
              <Button
                variant="ghost"
                mode="icon"
                aria-label="خروج"
                title="خروج"
                onClick={() => signOut({ callbackUrl: '/login' })}
              >
                <LogOut className="size-4.5!" />
              </Button>
            </>
          )}
        </div>
      </Container>
    </header>
  )
}
