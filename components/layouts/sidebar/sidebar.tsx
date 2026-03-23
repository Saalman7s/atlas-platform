'use client'

import Link from 'next/link'
import { ChevronFirst } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toAbsoluteUrl } from '@/lib/helpers'
import { useSidebar } from '@/hooks/use-sidebar'
import { Button } from '@/components/ui/button'
import { SidebarMenu } from './sidebar-menu'
import { SidebarFooter } from './sidebar-footer'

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
        <Link href="/dashboard">
          <div className="dark:hidden">
            <img
              src={toAbsoluteUrl('/media/app/default-logo.svg')}
              className="default-logo h-[22px] max-w-none"
              alt="Default Logo"
            />
            <img
              src={toAbsoluteUrl('/media/app/mini-logo.svg')}
              className="small-logo h-[22px] max-w-none"
              alt="Mini Logo"
            />
          </div>
          <div className="hidden dark:block">
            <img
              src={toAbsoluteUrl('/media/app/default-logo-dark.svg')}
              className="default-logo h-[22px] max-w-none"
              alt="Default Dark Logo"
            />
            <img
              src={toAbsoluteUrl('/media/app/mini-logo.svg')}
              className="small-logo h-[22px] max-w-none"
              alt="Mini Logo"
            />
          </div>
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

      <div className="overflow-hidden">
        <div className="w-(--sidebar-default-width)">
          <SidebarMenu />
        </div>
      </div>

      <SidebarFooter />
    </div>
  )
}
