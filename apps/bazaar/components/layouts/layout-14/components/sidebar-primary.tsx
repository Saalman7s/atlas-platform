// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/sidebar-primary.tsx
// انحراف عمدی: آیکون‌های بخش‌های بازار (عملیات/کالا/مالی/مدیریت) با KeenIcon
'use client';

import { cn } from '@/lib/utils';
import { KeenIcon, ScrollArea, Tooltip, TooltipContent, TooltipTrigger } from '@atlas/ui';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { SIDEBAR_SECTIONS, type SidebarSection } from '@/config/layout-14.config';

function sectionIsActive(section: SidebarSection, pathname: string): boolean {
  return section.rootPaths.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export function SidebarPrimary() {
  const pathname = usePathname();

  return (
    <div className="flex flex-col items-center justify-start shrink-0 px-2.5 py-2.5 gap-1 lg:w-(--sidebar-collapsed-width) border-e border-input bg-muted">
      <ScrollArea className="grow w-full">
        <div className="flex flex-col items-center gap-1 pt-2">
          {SIDEBAR_SECTIONS.map((section) => {
            const active = sectionIsActive(section, pathname);
            const firstPath = section.rootPaths[0];

            return (
              <Tooltip key={section.key}>
                <TooltipTrigger asChild>
                  <Link
                    href={firstPath}
                    className={cn(
                      'flex items-center justify-center rounded-md size-9 transition-colors',
                      'hover:bg-accent hover:text-foreground',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground',
                    )}
                  >
                    <KeenIcon icon={section.icon} className="size-4.5!" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">{section.title}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
