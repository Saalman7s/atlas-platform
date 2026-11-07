// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/sidebar-primary-menu.tsx
// انحراف عمدی: از config/menu.ts بازار می‌خواند، آیتم‌های ToolbarMenu را حذف می‌کند
'use client';

import { useCallback } from 'react';
import {
  AccordionMenu,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuLabel,
  ComingSoonBadge,
  comingSoonToast,
  KeenIcon,
} from '@atlas/ui';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { sidebarMenu } from '@/config/menu';
import { TOOLBAR_PATHS } from '@/config/layout-14.config';
import { useStoreSettings } from '@/providers/store-settings-provider';

export function SidebarPrimaryMenu() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { settings } = useStoreSettings();
  const role = (session?.user as { role?: string } | undefined)?.role ?? '';

  const matchPath = useCallback(
    (path: string) => pathname === path || (path.length > 1 && pathname.startsWith(`${path}/`)),
    [pathname],
  );

  // فیلتر: آیتم‌های toolbar و پروفایل از سایدبار خارج می‌شوند
  const sidebarItems = sidebarMenu.filter((item) => {
    if (!item.path) return false;
    if (TOOLBAR_PATHS.includes(item.path)) return false;
    if (item.path === '/profile') return false; // پروفایل در هدر است
    if (item.roles && item.roles.length > 0 && !item.roles.includes(role)) return false;
    if (item.feature === 'sponsor' && !settings.featureSponsor) return false;
    if (item.feature === 'exhibition' && !settings.featureExhibition) return false;
    if (item.feature === 'capital' && !settings.featureCapital) return false;
    if (item.feature === 'accounting' && !settings.featureAccounting) return false;
    if (item.feature === 'fixedAssets' && !settings.featureFixedAssets) return false;
    return true;
  });

  // گروه‌بندی: آیتم‌های بدون group → «عملیات»
  const groups = new Map<string, typeof sidebarItems>();
  for (const item of sidebarItems) {
    const g = item.group ?? 'عملیات';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(item);
  }

  return (
    <AccordionMenu
      selectedValue={pathname}
      matchPath={matchPath}
      type="multiple"
      className="space-y-5 px-2.5 pb-4"
      classNames={{
        label: 'text-xs font-normal text-muted-foreground mb-1',
        item: 'h-8.5 px-2.5 text-sm font-normal text-foreground hover:text-primary data-[selected=true]:bg-muted data-[selected=true]:text-primary',
      }}
    >
      {Array.from(groups.entries()).map(([groupTitle, items]) => (
        <AccordionMenuGroup key={groupTitle}>
          <AccordionMenuLabel>{groupTitle}</AccordionMenuLabel>
          {items.map((item) => (
            <AccordionMenuItem key={item.path} value={item.path!}>
              <Link
                href={item.path!}
                onClick={item.comingSoon ? () => comingSoonToast(item.title, item.expectedSprint) : undefined}
              >
                {item.icon && <KeenIcon icon={item.icon} className="size-4 opacity-60" />}
                <span className="flex-1 truncate">{item.title}</span>
                {item.comingSoon && <ComingSoonBadge expectedSprint={item.expectedSprint} />}
              </Link>
            </AccordionMenuItem>
          ))}
        </AccordionMenuGroup>
      ))}
    </AccordionMenu>
  );
}
