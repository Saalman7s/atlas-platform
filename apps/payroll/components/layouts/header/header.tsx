'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useScrollPosition } from '@/hooks/use-scroll-position';
import { Button, Sheet, SheetContent, SheetHeader, SheetBody, SheetTrigger } from '@atlas/ui';
import { Container } from '@/components/common/container';
import { HeaderUserMenu } from './header-user-menu';
import { ThemeToggle } from './theme-toggle';
import { LanguageSwitcher } from './language-switcher';
import { SidebarMenu } from '../sidebar/sidebar-menu';

export function Header() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const scrollPosition = useScrollPosition();

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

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
          <Link href="/dashboard" className="shrink-0 flex items-center gap-2 font-semibold text-primary">
            فیش حقوقی
          </Link>
          {isMobile && (
            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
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

        {/* دسکتاپ: لوگو */}
        <div className="hidden lg:flex items-center order-first">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-primary text-sm">
            سامانه فیش حقوقی
          </Link>
        </div>

        {/* Actions: user */}
        <div className="flex items-center gap-3 me-auto lg:me-0 lg:ms-auto">
          <LanguageSwitcher />
          <ThemeToggle />
          <HeaderUserMenu />
        </div>
      </Container>
    </header>
  );
}
