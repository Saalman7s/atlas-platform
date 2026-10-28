// Source: packages/core/ui/components/layouts/sidebar.tsx (vendor/metronic/…/sidebar.tsx)
// — کپی شده و breakpointها از `lg:` به `md:` تغییر یافته تا سایدبار از ۷۶۸px
// (تبلت) نمایش داشته باشد، نه فقط از ۱۰۲۴px (دسکتاپ).
//
// تفاوت‌های عمدی با @atlas/ui Sidebar:
//  ۱) `lg:fixed lg:top-0 ...` ← `md:fixed md:top-[var(--header-height)] ...`
//     روی تبلت، سایدبار از پایین هدر ثابت شروع می‌شود (`top: 60px`).
//     روی دسکتاپ، `lg:top-0` این را override می‌کند — سایدبار از بالای
//     viewport شروع می‌شود (هدر با `inset-inline-start` از demo1.css کنار می‌رود).
//  ۲) `sidebar-header hidden lg:flex` ← `hidden md:flex` — دکمه‌ی toggle
//     (جمع‌کردن/باز کردن) از تبلت به بالا نمایش دارد.
//  ۳) رفتار دکمه‌ی toggle: دسکتاپ = `toggleCollapse` (collapse به ۸۰px)؛
//     تبلت = `toggle` (پنهان/نمایش کامل). breakpoint تشخیص از useIsMobile(1024).
//  ۴) در apps/smart-org وابستگی مستقیم به `@atlas/ui` Sidebar برداشته شد تا
//     بتوان breakpointها را بدون تغییر @atlas/ui (که shared است) کنترل کرد.
//
// منبع Metronic upstream جهت مقایسه:
//   vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo1/components/sidebar.tsx
'use client'

import Link from 'next/link'
import { ChevronFirst, Menu } from 'lucide-react'
import { Button } from '@atlas/ui'
import { useIsMobile } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { useSidebar } from '@/hooks/use-sidebar'
import { branding } from '@/config/branding'
import { SidebarMenu } from './sidebar-menu'

/** اولین حرف نام برند — نشان حالت جمع‌شده */
const LOGO_INITIAL = branding.shortName.trim().charAt(0)

export function Sidebar() {
  const { isCollapsed, toggleCollapse, toggle } = useSidebar()
  // دسکتاپ (≥ 1024px): toggle ← collapse به ۸۰px
  // تبلت (768–1023px): toggle ← پنهان/نمایش کامل
  const isDesktop = !useIsMobile(1024)
  const handleToggle = isDesktop ? toggleCollapse : toggle
  const ariaLabel = isDesktop
    ? isCollapsed ? 'باز کردن منو' : 'بستن منو'
    : 'بستن منو'

  return (
    <div
      className={cn(
        'sidebar bg-background',
        // تبلت (md+): ثابت، با border، از پایین هدر تا پایین صفحه
        'md:border-e md:border-border',
        'md:fixed md:top-[var(--header-height)] md:bottom-0 md:z-20 md:flex',
        // دسکتاپ (lg+): از بالای viewport (هدر با inset-inline-start کنار می‌رود)
        'lg:top-0',
        // همیشه: flex-col
        'flex-col items-stretch shrink-0',
        'dark',
      )}
    >
      {/* سرتیتر سایدبار: لوگو + دکمه‌ی collapse/hide — از md+ نمایش می‌یابد */}
      <div className="sidebar-header hidden md:flex items-center relative justify-between px-3 lg:px-6 shrink-0">
        <Link
          href="/dashboard"
          className="flex items-center"
          aria-label={`${branding.name} — ${branding.tagline}`}
        >
          {/* حالت باز */}
          <span className="default-logo">
            <span className="flex items-center gap-2.5 py-5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-base font-bold text-primary-foreground">
                {LOGO_INITIAL}
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-bold text-mono">{branding.shortName}</span>
                <span className="text-[11px] text-muted-foreground">{branding.tagline}</span>
              </span>
            </span>
          </span>

          {/* حالت جمع‌شده — demo1.css این را `display:flex` می‌کند */}
          <span className="small-logo size-7 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
            {LOGO_INITIAL}
          </span>
        </Link>

        {/* دکمه‌ی toggle: دسکتاپ = collapse؛ تبلت = hide */}
        <Button
          onClick={handleToggle}
          size="sm"
          mode="icon"
          variant="outline"
          className={cn(
            'size-7 absolute start-full top-2/4 rtl:translate-x-2/4 -translate-x-2/4 -translate-y-2/4',
            // دسکتاپ: چرخش نشان می‌دهد که collapse/expand است
            isDesktop && (isCollapsed ? 'ltr:rotate-180' : 'rtl:rotate-180'),
          )}
          aria-label={ariaLabel}
        >
          {/* دسکتاپ: ChevronFirst (collapse icon)؛ تبلت: Menu (بستن با همان دکمه) */}
          {isDesktop ? (
            <ChevronFirst className="size-4!" />
          ) : (
            <Menu className="size-4!" />
          )}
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
