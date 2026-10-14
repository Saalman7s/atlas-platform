// Source: apps/payroll/components/layouts/sidebar/sidebar.tsx — و نه
// apps/mizban/.../sidebar.tsx. میزبان کلاس `.default-logo` و utility ی `flex` را
// روی یک المان گذاشته و `small-logo` ندارد؛ هر دو ایراد در payroll
// (۱۴۰۵/۰۶/۳۰) پیدا و رفع شده‌اند و تکرارشان این‌جا یعنی سایدبارِ جمع‌شده خراب:
//   • قاعده‌های جمع‌شدن در `styles/metronic/demo1.css` داخل `@layer components`
//     هستند و لایه‌ی utilities ی Tailwind بعد از components می‌آید، پس یک
//     `flex` ساده روی `.default-logo` همان `display:none` را بی‌اثر می‌کند و هر
//     دو لوگو با هم دیده می‌شوند. چیدمان روی یک span داخلی است.
//   • بدون `.small-logo` سایدبارِ جمع‌شده کاملاً بی‌لوگو می‌ماند.
// عرض سایدبارِ جمع‌شده ۸۰px است و `sidebar-header` هم `lg:px-6` دارد ⇒ فقط ۳۲px
// جا می‌ماند، پس نشان کوچک ≤ ۲۸px.
//
// برخلاف payroll این‌جا فایل تصویری نیست: `public/media` ی این اپ فقط دو
// illustration دارد و `branding.logo` به `/media/app/logo.svg` ی موجودنبود اشاره
// می‌کند. تا رسیدن نشان واقعی، لوگو تایپوگرافیک است (نه <img> ی شکسته).
// TODO: وقتی نشان برند آمد، `branding.logo` / یک `branding.logoMini` را
// جای این دو span بگذار — همین دو span، بدون تغییر ساختار.
'use client'

import Link from 'next/link'
import { Sidebar as CoreSidebar } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { branding } from '@/config/branding'
import { SidebarMenu } from './sidebar-menu'

/** اولین حرف نام برند — نشان حالت جمع‌شده */
const LOGO_INITIAL = branding.shortName.trim().charAt(0)

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar()

  return (
    <CoreSidebar
      logo={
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

          {/* حالت جمع‌شده — demo1.css این را `display:flex` می‌کند، پس
              وسط‌چین با items/justify است نه با text-center/leading. */}
          <span className="small-logo size-7 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
            {LOGO_INITIAL}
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
