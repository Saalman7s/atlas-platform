// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-1/components/sidebar.tsx
//         (از طریق @atlas/ui — همان مسیری که apps/etebar می‌رود)
//
// نسخه‌ی قبلی این فایل یک fork محلی از سایدبار مشترک بود و سه ایراد داشت:
//   ۱) `lg:border-s` — در RTL سایدبار سمت راست است، پس خطِ جداکننده باید لبه‌ی end
//      (چپ) باشد نه start؛ خط روی لبه‌ی راست صفحه کشیده می‌شد.
//   ۲) `w-[250px]` هاردکد، در حالی که `--sidebar-default-width` برابر ۲۸۰px است —
//      منو ۳۰px از عرض سایدبار عقب می‌ماند.
//   ۳) نداشتن `small-logo` — در حالت جمع‌شده CSS دمو۱ کلاس `default-logo` را مخفی
//      می‌کند و به‌جایش `small-logo` را نشان می‌دهد؛ چون چنین المانی نبود، سایدبارِ
//      جمع‌شده کاملاً بدون لوگو می‌ماند.
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Sidebar as CoreSidebar } from '@atlas/ui'
import { toAbsoluteUrl } from '@/lib/helpers'
import { useSidebar } from '@/hooks/use-sidebar'
import { branding } from '@/config/branding'
import { SidebarMenu } from './sidebar-menu'
import { PortalSidebarMenu } from './portal-sidebar-menu'

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar()
  const pathname = usePathname()
  const isPortal = pathname.startsWith('/portal')

  return (
    <CoreSidebar
      logo={
        <Link
          href={isPortal ? '/portal/payslips' : '/dashboard'}
          className="flex items-center"
          aria-label={`${branding.name} — ${branding.tagline}`}
        >
          {/* حالت باز: نشان + نام برند و زیرعنوانش.
              ⚠️ روی خودِ `.default-logo` و `.small-logo` هیچ utility نمایشی (flex/
              hidden/block) نگذار: قاعده‌های جمع‌شدن در demo1.css داخل `@layer
              components` هستند و در Tailwind لایه‌ی utilities بعد از components
              می‌آید، پس یک کلاس `flex` ساده، `display:none`ِ حالت جمع‌شده را بی‌اثر
              می‌کند و هر دو لوگو با هم نمایش داده می‌شوند. چیدمان را به یک span
              داخلی بسپار. */}
          <span className="default-logo">
            <span className="flex items-center gap-2.5">
              {/* چیپ سفید: لوگو پس‌زمینه‌ی شفاف دارد و متن «ثبت ۴۶۴۲۵» داخلش تیره
                  است، روی سایدبار تیره بدون این پس‌زمینه خوانا نمی‌ماند. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={toAbsoluteUrl(branding.logo)}
                className="h-10 w-auto max-w-none shrink-0 rounded-md bg-white p-1"
                alt={branding.name}
              />
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-bold text-mono">{branding.name}</span>
                <span className="text-[11px] text-muted-foreground">
                  {branding.tagline}
                </span>
              </span>
            </span>
          </span>

          {/* حالت جمع‌شده: فقط نشان مربعی.
              عرض سایدبارِ جمع‌شده ۸۰px است و sidebar-header هم `lg:px-6` دارد، یعنی
              فقط ۳۲px جا می‌ماند — نشان باید از آن کوچک‌تر باشد وگرنه از کادر می‌زند بیرون. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={toAbsoluteUrl(branding.logoMini)}
            className="small-logo size-7 max-w-none shrink-0 rounded-md bg-white p-0.5"
            alt={branding.name}
          />
        </Link>
      }
      isCollapsed={isCollapsed}
      onToggleCollapse={toggleCollapse}
    >
      {isPortal ? <PortalSidebarMenu /> : <SidebarMenu />}
    </CoreSidebar>
  )
}
