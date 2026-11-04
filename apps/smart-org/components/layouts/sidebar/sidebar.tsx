// Source: apps/payroll/components/layouts/sidebar/sidebar.tsx (thin CoreSidebar wrapper)
// — با `breakpoint="md"` تا سایدبار از ۷۶۸px (تبلت) نمایش یابد.
// onTabletToggle={toggle}: روی تبلت دکمه‌ی sidebar-header سایدبار را کاملاً پنهان
// می‌کند (toggle) نه collapse به ۸۰px.  روی دسکتاپ (≥ 1024px) همان toggleCollapse.
// منطق تبلت (dashboard-layout.tsx / header.tsx) دست‌نخورده است.
'use client'

import Link from 'next/link'
import { Sidebar as CoreSidebar } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { branding } from '@/config/branding'
import { SidebarMenu } from './sidebar-menu'
import { SidebarChats } from './sidebar-chats'

export function Sidebar() {
  const { isCollapsed, toggleCollapse, toggle } = useSidebar()

  return (
    <CoreSidebar
      breakpoint="md"
      logo={
        <Link
          href="/dashboard"
          className="flex items-center"
          aria-label={`${branding.name} — ${branding.tagline}`}
        >
          {/* حالت باز — ⚠️ روی خودِ `.default-logo` utility نمایشی نگذار (ر.ک. payroll) */}
          {/* لوگو با <img> ساده (نه next/image) تا size-9/p-1 مشکل نسازد */}
          <span className="default-logo">
            <span className="flex items-center gap-2.5 py-5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/90 p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={branding.logo} alt={branding.name} width={28} height={28} className="object-contain" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-bold text-mono">{branding.shortName}</span>
                <span className="text-[11px] text-muted-foreground">{branding.tagline}</span>
              </span>
            </span>
          </span>

          {/* حالت جمع‌شده — demo1.css این را `display:flex` می‌کند */}
          <span className="small-logo size-9 shrink-0 items-center justify-center rounded-lg bg-white/90 p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={branding.logo} alt={branding.name} width={28} height={28} className="object-contain" />
          </span>
        </Link>
      }
      isCollapsed={isCollapsed}
      onToggleCollapse={toggleCollapse}
      onTabletToggle={toggle}
    >
      <SidebarMenu />
      <SidebarChats />
    </CoreSidebar>
  )
}
