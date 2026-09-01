// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/components/sidebar-secondary.tsx
// انحراف عمدی: فقط SidebarPrimaryMenu — workspaces/communities/resources بازار ندارد (TODO)
'use client';

import { ScrollArea } from '@atlas/ui';
import { SidebarPrimaryMenu } from './sidebar-primary-menu';

export function SidebarSecondary() {
  return (
    <ScrollArea className="grow shrink-0 h-[calc(100vh-1rem)] lg:h-[calc(100vh-4rem)] mt-0 mb-2.5">
      {/* TODO: sidebar-search (Metronic upstream) */}
      <div className="pt-2.5">
        <SidebarPrimaryMenu />
      </div>
      {/* TODO: SidebarWorkspacesMenu, SidebarCommunities, SidebarResourcesMenu (Metronic upstream) */}
    </ScrollArea>
  );
}
