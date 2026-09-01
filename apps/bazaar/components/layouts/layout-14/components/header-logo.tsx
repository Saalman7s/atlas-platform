// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/header-logo.tsx
// انحراف عمدی: team dropdown حذف شده (TODO) — فقط عنوان فروشگاه و دکمهٔ تاشوی سایدبار
'use client';

import { useEffect, useState } from 'react';
import { Menu, PanelRight } from 'lucide-react';
import { useLayout } from '../context';
import {
  Button,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
} from '@atlas/ui';
import { SidebarPrimary } from './sidebar-primary';
import { SidebarSecondary } from './sidebar-secondary';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useStoreSettings } from '@/providers/store-settings-provider';
import { storeTitle } from '@/lib/store-settings';

export function HeaderLogo() {
  const pathname = usePathname();
  const { isMobile, sidebarToggle } = useLayout();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { settings } = useStoreSettings();

  useEffect(() => {
    const id = requestAnimationFrame(() => setIsSheetOpen(false));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return (
    <div className="flex border-e border-border items-center gap-2 lg:w-(--sidebar-width)">
      <div className="flex items-center w-full">
        {/* لوگو / آیکون کوچک */}
        <div className="flex items-center justify-center shrink-0 border-e border-border w-(--sidebar-collapsed-width) h-(--header-height) bg-muted">
          <Link href="/pos" className="text-primary font-bold text-lg">ب</Link>
        </div>

        {/* موبایل: دکمهٔ باز کردن sheet سایدبار */}
        {isMobile && (
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <Button
              variant="ghost"
              mode="icon"
              size="sm"
              className="ms-5.5"
              onClick={() => setIsSheetOpen(true)}
            >
              <Menu className="size-4" />
            </Button>
            <SheetContent className="p-0 gap-0 w-[280px]" side="left" close={false}>
              <SheetHeader className="p-0 space-y-0" />
              <SheetBody className="flex grow p-0">
                <SidebarPrimary />
                <SidebarSecondary />
              </SheetBody>
            </SheetContent>
          </Sheet>
        )}

        {/* عنوان فروشگاه + دکمهٔ تاشو (دسکتاپ) */}
        <div className="flex w-full grow items-center justify-between px-4 gap-2.5">
          <Link
            href="/pos"
            className="text-sm font-semibold text-foreground truncate"
            title={storeTitle(settings)}
          >
            {storeTitle(settings)}
          </Link>

          {/* TODO: team/workspace switcher (Metronic upstream) */}

          <Button
            mode="icon"
            variant="ghost"
            onClick={sidebarToggle}
            className="hidden lg:inline-flex text-muted-foreground hover:text-foreground shrink-0"
          >
            <PanelRight className="-rotate-180 in-data-[sidebar-open=false]:rotate-0 opacity-100" />
          </Button>
        </div>
      </div>
    </div>
  );
}
