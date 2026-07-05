'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@atlas/ui';
import { useScrollPosition } from '@/hooks/use-scroll-position';
import { Button, Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetTrigger } from '@atlas/ui';
import { Container } from '@/components/common/container';
import { HeaderUserMenu } from './header-user-menu';
import { ThemeToggle } from './theme-toggle';
import { LanguageSwitcher } from './language-switcher';
import { SidebarMenu } from '../sidebar/sidebar-menu';
import { PortalSidebarMenu } from '../sidebar/portal-sidebar-menu';
import { PortalUserMenu } from './portal-user-menu';

export function Header() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const scrollPosition = useScrollPosition();
  const isPortal = pathname.startsWith('/portal');

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setIsSidebarOpen(false);
  }

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 end-0 flex items-stretch shrink-0 border-b border-transparent bg-background pe-[var(--removed-body-scroll-bar-size,0px)]',
        scrollPosition > 0 && 'border-b border-border',
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        {/* موبایل: لوگو + همبرگر */}
        <div className="flex gap-2 lg:hidden items-center order-first">
          <Link href={isPortal ? "/portal/payslips" : "/dashboard"} className="shrink-0 flex items-center gap-2 font-semibold text-primary">
            <div className="flex flex-col leading-tight"><span className="text-xs font-bold">پارس هونام</span><span className="text-[10px]">فیش حقوقی</span></div>
          </Link>
          {isMobile && (
            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" mode="icon">
                  <Menu className="text-muted-foreground/70" />
                </Button>
              </SheetTrigger>
              <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
                <SheetHeader className="p-0 space-y-0">
                  <SheetTitle className="sr-only">منو</SheetTitle>
                </SheetHeader>
                <SheetBody className="p-0 overflow-y-auto">
                  {isPortal ? <PortalSidebarMenu /> : <SidebarMenu />}
                </SheetBody>
              </SheetContent>
            </Sheet>
          )}
        </div>

        {/* دسکتاپ: لوگو */}
        <div className="hidden lg:flex items-center order-first">
          <Link 
            href={isPortal ? "/portal/payslips" : "/dashboard"} 
            className="flex items-center gap-2 font-semibold text-primary text-sm"
          >
            <span className="font-bold">پارس هونام</span>
            <span className="text-muted-foreground">|</span>
            <span className="text-xs">سامانه فیش حقوقی</span>
          </Link>
        </div>

        {/* Actions: user */}
        <div className="flex items-center gap-3 me-auto lg:me-0 lg:ms-auto">
          {/* <LanguageSwitcher /> */}
          <ThemeToggle />
          {isPortal ? <PortalUserMenu /> : <HeaderUserMenu />}
        </div>
      </Container>
    </header>
  );
}
