'use client';

import { usePathname } from 'next/navigation';
import { SidebarHeader } from './sidebar-header';
import { SidebarMenu } from './sidebar-menu';
import { PortalSidebarMenu } from './portal-sidebar-menu';

export function Sidebar() {
  const pathname = usePathname();
  const isPortal = pathname.startsWith('/portal');

  return (
    <div
      suppressHydrationWarning
      className="sidebar bg-background lg:border-s lg:border-border lg:fixed lg:top-0 lg:bottom-0 lg:start-0 lg:z-20 lg:flex flex-col items-stretch shrink-0"
    >
      <SidebarHeader />
      <div className="overflow-y-auto flex-1">
        <div className="w-[250px]">
          {isPortal ? <PortalSidebarMenu /> : <SidebarMenu />}
        </div>
      </div>
    </div>
  );
}
