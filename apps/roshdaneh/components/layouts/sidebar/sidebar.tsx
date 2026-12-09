// Source: apps/etebar/components/layouts/sidebar/sidebar.tsx
'use client'

import Link from 'next/link'
import { Sidebar as CoreSidebar } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { SidebarMenu } from './sidebar-menu'

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar()

  return (
    <CoreSidebar
      logo={
        <Link href="/dashboard/hosting/overview" className="default-logo flex items-center gap-2 py-5">
          <span className="text-lg font-bold text-foreground">میزبان</span>
        </Link>
      }
      isCollapsed={isCollapsed}
      onToggleCollapse={toggleCollapse}
    >
      <SidebarMenu />
    </CoreSidebar>
  )
}
