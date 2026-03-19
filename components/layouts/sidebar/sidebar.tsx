'use client'

import Link from 'next/link'
import { ChevronFirst } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSidebar } from '@/hooks/use-sidebar'
import { Button } from '@/components/ui/button'
import { SidebarMenu } from './sidebar-menu'
import { SidebarFooter } from './sidebar-footer'

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar()

  return (
    <div
      className={cn(
        'sidebar bg-background border-e border-border lg:fixed lg:top-0 lg:bottom-0 lg:z-20 flex flex-col items-stretch shrink-0',
        'dark'
      )}
    >
      {/* Sidebar Header */}
      <div className="sidebar-header hidden lg:flex items-center relative justify-between px-3 lg:px-6 shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex items-center justify-center size-8 rounded-lg bg-primary text-primary-foreground font-bold text-sm shrink-0">
            ا
          </div>
          <span className="default-logo text-foreground font-semibold text-sm">
            سامانه اعتبارات
          </span>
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

      {/* Sidebar Body */}
      <div className="overflow-hidden flex-1">
        <div className="w-(--sidebar-default-width)">
          <SidebarMenu />
        </div>
      </div>

      {/* Sidebar Footer */}
      <SidebarFooter />
    </div>
  )
}
