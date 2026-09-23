// Source: apps/etebar/components/layouts/header/header.tsx
//
// نسخه‌ی قبلی به‌جای breadcrumb، نام برند را در هدر دسکتاپ تکرار می‌کرد — در دموی
// demo1 مترونیک لوگو فقط در سایدبار است و هدر breadcrumbِ مسیر جاری را نشان می‌دهد.
// دکمه‌ی جداگانه‌ی ThemeToggle هم حذف شد چون «حالت نمایش» از قبل داخل منوی کاربر بود.
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, SquareChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toAbsoluteUrl } from '@/lib/helpers'
import { useIsMobile } from '@atlas/ui'
import { useScrollPosition } from '@/hooks/use-scroll-position'
import {
  Button,
  Container,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@atlas/ui'
import { branding } from '@/config/branding'
import { HeaderBreadcrumb } from './header-breadcrumb'
import { HeaderUserMenu } from './header-user-menu'
import { PortalUserMenu } from './portal-user-menu'
import { SidebarMenu } from '../sidebar/sidebar-menu'
import { PortalSidebarMenu } from '../sidebar/portal-sidebar-menu'

export function Header() {
  const [isSidebarSheetOpen, setIsSidebarSheetOpen] = useState(false)
  const [isMegaMenuSheetOpen, setIsMegaMenuSheetOpen] = useState(false)
  const pathname = usePathname()
  const mobileMode = useIsMobile()
  const scrollPosition = useScrollPosition()
  const headerSticky = scrollPosition > 0
  const isPortal = pathname.startsWith('/portal')

  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsSidebarSheetOpen(false)
    setIsMegaMenuSheetOpen(false)
  }

  const menu = isPortal ? <PortalSidebarMenu /> : <SidebarMenu />

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border',
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        {/* موبایل: لوگو + منوی سایدبار + منوی مسیر — سمت راست (start) در RTL */}
        <div className="flex lg:hidden items-center gap-2.5 order-first">
          <Link
            href={isPortal ? '/portal/payslips' : '/dashboard'}
            className="shrink-0"
            aria-label={branding.name}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={toAbsoluteUrl(branding.logo)}
              className="h-[28px] w-auto max-w-none"
              alt={branding.name}
            />
          </Link>
          <div className="flex items-center">
            {mobileMode && (
              <Sheet open={isSidebarSheetOpen} onOpenChange={setIsSidebarSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" mode="icon" aria-label="منوی اصلی">
                    <Menu className="text-muted-foreground/70" />
                  </Button>
                </SheetTrigger>
                <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
                  <SheetHeader className="p-0 space-y-0">
                    <SheetTitle className="sr-only">منوی اصلی</SheetTitle>
                  </SheetHeader>
                  <SheetBody className="p-0 overflow-y-auto">{menu}</SheetBody>
                </SheetContent>
              </Sheet>
            )}
            {mobileMode && (
              <Sheet open={isMegaMenuSheetOpen} onOpenChange={setIsMegaMenuSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" mode="icon" aria-label="مسیر جاری">
                    <SquareChevronRight className="text-muted-foreground/70 rotate-180" />
                  </Button>
                </SheetTrigger>
                <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
                  <SheetHeader className="p-0 space-y-0">
                    <SheetTitle className="sr-only">مسیر جاری</SheetTitle>
                  </SheetHeader>
                  <SheetBody className="p-5 overflow-y-auto">
                    <HeaderBreadcrumb />
                  </SheetBody>
                </SheetContent>
              </Sheet>
            )}
          </div>
        </div>

        {/* دسکتاپ: مسیر جاری — سمت راست (start) */}
        <div className="hidden lg:flex items-center order-first">
          <HeaderBreadcrumb />
        </div>

        {/* اکشن‌ها: منوی کاربر — سمت چپ (end) */}
        <div className="flex items-center gap-3 me-auto lg:me-0 lg:ms-auto">
          {/* TODO: LanguageSwitcher — تا وقتی جز فارسی زبان دیگری فعال نشده پنهان است
          <LanguageSwitcher /> */}
          {isPortal ? <PortalUserMenu /> : <HeaderUserMenu />}
        </div>
      </Container>
    </header>
  )
}
