// Source: apps/mizban/components/layouts/dashboard-layout.tsx (۴۱ خط، همان
// الگوی apps/etebar — و در ریشه vendor/metronic/.../layout-1).
//
// تفاوت‌ها با میزبان، همه عمدی:
//  ۱) `sidebarCollapse` ی `config/settings.config.ts` واقعاً مقدار اولیه‌ی
//     سایدبار را تعیین می‌کند. در میزبان آن کلید نوشته شده ولی هیچ‌وقت خوانده
//     نمی‌شود، و حالت جمع‌شده فقط از `localStorage` ی zustand می‌آید — یعنی
//     کاربر تازه همیشه سایدبارِ باز می‌گیرد هرچه در config باشد.
//  ۲) `role="content"` ی میزبان روی <main> حذف شد: نقش ARIA ی معتبری نیست
//     (بالادست — vendor/metronic/.../layouts/demo1/layout.tsx:59 — هم همین را
//     دارد، یعنی اشتباهِ خودِ قالب است) و هیچ قاعده‌ای در `demo1.css` به آن
//     بند نیست. <main> خودش `role="main"` است. بررسی شد: `.content` هم در
//     `demo1.css`/`config.reui.css` هیچ قاعده‌ای ندارد، پس جایگزینش نکردیم.
'use client'

import { ReactNode, useEffect } from 'react'
import { useIsMobile } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useBodyClass } from '@/hooks/use-body-class'
import { APP_SETTINGS } from '@/config/settings.config'
import { Sidebar } from './sidebar/sidebar'
import { Header } from './header/header'
import { Footer } from './footer/footer'

export function DashboardLayout({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  const { isCollapsed, toggleCollapse } = useSidebar()

  // یک‌بار در عمر برنامه: اگر config جمع‌شده می‌خواهد و حالتِ ذخیره‌شده‌ای
  // نیست، همان را اعمال کن. `localStorage` (انتخابِ خودِ کاربر) همیشه برنده
  // است — پس این فقط پیش‌فرضِ کاربر تازه را درست می‌کند.
  useEffect(() => {
    const hasStoredPreference = !!window.localStorage.getItem('sidebar-state')
    if (!hasStoredPreference && APP_SETTINGS.layouts.demo1.sidebarCollapse && !isCollapsed) {
      toggleCollapse()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useBodyClass('demo1 sidebar-fixed header-fixed')
  useBodyClass(isCollapsed ? 'sidebar-collapse' : '')

  // کلاس انتقال بعد از اولین رندر اضافه می‌شود، وگرنه سایدبار در لحظه‌ی
  // بارگذاری یک‌بار انیمیشن می‌خورد.
  useEffect(() => {
    const timer = setTimeout(() => {
      document.body.classList.add('layout-initialized')
    }, 300)
    return () => {
      clearTimeout(timer)
      document.body.classList.remove('layout-initialized')
    }
  }, [])

  return (
    <>
      {!isMobile && <Sidebar />}
      <div className="wrapper flex grow flex-col">
        <Header />
        <main className="grow pt-5">{children}</main>
        <Footer />
      </div>
    </>
  )
}
