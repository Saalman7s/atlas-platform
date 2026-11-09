// Source: apps/etebar/components/layouts/sidebar/sidebar.tsx
'use client'

import Link from 'next/link'
import { Sidebar as CoreSidebar } from '@atlas/ui'
import { useSidebar } from '../hooks/use-sidebar'
import { SidebarMenu } from './sidebar-menu'

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar()

  return (
    <CoreSidebar
      logo={
        // etebar این‌جا دو تصویر لوگو دارد (/media/app/logo-typo-350.png و tavonigas.png).
        // دارایی برند این کارفرما در public این اپ نیست و public/** هم مالکِ دیگری دارد ⇒
        // لوگوی نوشتاری با توکن‌های تم، هم‌شکل با نشانِ صفحه‌ی ورود.
        // TODO: جایگزینی با تصویر لوگوی کارفرما وقتی در public/media/app نشست —
        // کلاس‌های `default-logo` / `small-logo` همان‌هایی‌اند که CSS مترونیک در حالت
        // جمع‌شده‌ی سایدبار بین‌شان سوییچ می‌کند.
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
            ب
          </span>
          <span className="default-logo text-base font-semibold text-mono whitespace-nowrap">
            سامانه بارنامه
          </span>
        </Link>
      }
      isCollapsed={isCollapsed}
      onToggleCollapse={toggleCollapse}
    >
      <SidebarMenu />
    </CoreSidebar>
  )
}
