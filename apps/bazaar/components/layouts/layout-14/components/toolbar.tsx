// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/toolbar.tsx
'use client';

import { Fragment, ReactNode } from 'react';
import { useMenu } from '@/hooks/use-menu';
import { sidebarMenu } from '@/config/menu';
import { TOOLBAR_MENU, TOOLBAR_PATHS } from '@/config/layout-14.config';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@atlas/ui';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

// همهٔ منوها برای breadcrumb
const allMenuItems = [
  ...TOOLBAR_MENU.map((i) => ({ title: i.title, path: i.path })),
  ...sidebarMenu.filter((i) => i.path && !TOOLBAR_PATHS.includes(i.path) && i.path !== '/profile'),
];

function Toolbar({ children }: { children?: ReactNode }) {
  return (
    <div className="py-2.5 lg:py-0 lg:fixed top-(--header-height) start-[calc(var(--sidebar-width))] lg:in-data-[sidebar-open=false]:start-[calc(var(--sidebar-collapsed-width))] transition-all duration-300 end-0 z-10 px-5 flex flex-wrap items-center justify-between gap-2.5 min-h-(--toolbar-height) bg-background border-b border-border shrink-0">
      {children}
    </div>
  );
}

function ToolbarActions({ children }: { children?: ReactNode }) {
  return <div className="flex items-center gap-2.5">{children}</div>;
}

function ToolbarBreadcrumbs() {
  const pathname = usePathname();
  const { getBreadcrumb } = useMenu(pathname);
  const items = getBreadcrumb(allMenuItems);

  if (items.length === 0) return null;

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href="/pos">خانه</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <Fragment key={index}>
              <BreadcrumbSeparator className="text-xs text-muted-foreground">/</BreadcrumbSeparator>
              <BreadcrumbItem>
                {!isLast ? (
                  <BreadcrumbLink asChild>
                    <Link href={item.path ?? '#'}>{item.title}</Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage>{item.title}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function ToolbarHeading({ children }: { children: ReactNode }) {
  return <div className="flex flex-col md:flex-row md:items-center flex-wrap gap-1 lg:gap-5">{children}</div>;
}

export { Toolbar, ToolbarActions, ToolbarBreadcrumbs, ToolbarHeading };
