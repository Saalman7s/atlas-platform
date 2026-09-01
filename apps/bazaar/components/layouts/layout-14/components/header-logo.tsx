// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/header-logo.tsx
// انحراف عمدی (به درخواست سعید): team dropdown حذف شده (TODO)؛ لوگوی «ب» دیگر در
// جعبهٔ جدا با border/bg-muted نیست — کنار عنوان فروشگاه، در یک ردیف؛ خط جداکنندهٔ
// عمودی بین این بلوک و منوی هدر هم حذف شد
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
    <div className="flex items-center gap-2 lg:w-(--sidebar-width) px-4">
      {/* موبایل: دکمهٔ باز کردن sheet سایدبار */}
      {isMobile && (
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <Button
            variant="ghost"
            mode="icon"
            size="sm"
            onClick={() => setIsSheetOpen(true)}
          >
            <Menu className="size-4" />
          </Button>
          <SheetContent className="p-0 gap-0 w-[280px]" side="left" close={false}>
            <SheetHeader className="p-0 space-y-0" />
            <SheetBody className="flex grow p-0">
              <SidebarSecondary />
            </SheetBody>
          </SheetContent>
        </Sheet>
      )}

      {/* لوگو + عنوان فروشگاه در یک ردیف */}
      <Link
        href="/pos"
        className="flex items-center gap-1.5 min-w-0 grow"
        title={storeTitle(settings)}
      >
        <span className="shrink-0 text-primary font-bold text-lg leading-none">ب</span>
        <span className="text-sm font-semibold text-foreground truncate">{storeTitle(settings)}</span>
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
  );
}
