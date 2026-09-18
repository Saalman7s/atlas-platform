'use client'

import Link from 'next/link'
import { toAbsoluteUrl } from '@/lib/helpers'
import { Sidebar as CoreSidebar } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { SidebarMenu } from './sidebar-menu'

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar()

  return (
    <CoreSidebar
      logo={
        <Link href="/dashboard">
          <div className="dark:hidden">
            <img src={toAbsoluteUrl('/media/app/logo-typo-350.png')} className="default-logo h-[70px] max-w-none" alt="لوگوی اصلی" />
            <img src={toAbsoluteUrl('/media/app/tavonigas.png')} className="small-logo h-[22px] max-w-none" alt="لوگوی کوچک" />
          </div>
          <div className="hidden dark:block">
            <img src={toAbsoluteUrl('/media/app/logo-typo-350.png')} className="default-logo h-[70px] max-w-none" alt="لوگوی تیره" />
            <img src={toAbsoluteUrl('/media/app/tavonigas.png')} className="small-logo h-[22px] max-w-none" alt="لوگوی کوچک" />
          </div>
        </Link>
      }
      isCollapsed={isCollapsed}
      onToggleCollapse={toggleCollapse}
    >
      <SidebarMenu />
    </CoreSidebar>
  )
}
