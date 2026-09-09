// Source: apps/mizban/components/layouts/sidebar/sidebar.tsx
// نام محصول از config/branding.ts می‌آید (S1-R) — لوگوی مؤسسه در TenantSettings.logoUrl
'use client'

import Link from 'next/link'
import { ChevronFirst } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSidebar } from '@/hooks/use-sidebar'
import { Button } from '@atlas/ui'
import { SidebarMenu } from './sidebar-menu'
import { branding } from '@/config/branding'

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar()

  return (
    <div
      className={cn(
        'sidebar bg-background lg:border-e lg:border-border lg:fixed lg:top-0 lg:bottom-0 lg:z-20 lg:flex flex-col items-stretch shrink-0',
        'dark'
      )}
    >
      <div className="sidebar-header hidden lg:flex items-center relative justify-between px-3 lg:px-6 shrink-0">
        <Link href="/dashboard" className="default-logo flex items-center gap-2 py-5">
          <span className="text-lg font-bold text-foreground">{branding.name}</span>
        </Link>
        <Button
          onClick={toggleCollapse}
          size="sm"
          mode="icon"
          variant="outline"
          className={cn(
            'size-7 absolute start-full top-2/4 rtl:translate-x-2/4 -translate-x-2/4 -translate-y-2/4',
            isCollapsed ? 'ltr:rotate-180' : 'rtl:rotate-180'
          )}
          aria-label={isCollapsed ? 'باز کردن منو' : 'بستن منو'}
        >
          <ChevronFirst className="size-4!" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="w-(--sidebar-default-width)">
          <SidebarMenu />
        </div>
      </div>
    </div>
  )
}
