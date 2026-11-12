// Source: apps/etebar/components/layouts/dashboard-layout.tsx
//
// VKL-M11/3c (تصمیم سعید) — سایدبار مشکی demo1 همه‌جا دست‌نخورده می‌ماند. روی
// روت دستیار (`/dashboard/assistant`) فقط دو چیز فرق می‌کند:
//  ۱) سایدبار به حالتِ جمع‌شده‌ی خودِ demo1 می‌رود (ستون آیکون‌ها — شکلی که
//     عملاً همان ستون آیکونی demo4 است). کلیدِ خودش هنوز بازش می‌کند.
//  ۲) کنارش ستون دوم اضافه می‌شود: فهرست گفت‌وگوها
//     (`sidebar/assistant-chats-column.tsx`، پورت از ستون دومِ سازمان هوشمند).
// جابه‌جایی قابِ محتوا و هدر به اندازه‌ی ستون دوم، در خودِ
// `sidebar/assistant-chats-column.tsx` با یک <style> بی‌لایه انجام می‌شود —
// دلیلش (و اینکه چرا utility ی important ی Tailwind این‌جا کار نمی‌کند) در
// هدرِ همان فایل، بند ۲.
'use client'

import { ReactNode, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useIsMobile } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useBodyClass } from '@/hooks/use-body-class'
import { Sidebar } from './sidebar/sidebar'
import { AssistantChatsColumn } from './sidebar/assistant-chats-column'
import { isAssistantRoute } from './assistant-route'
import { Header } from './header/header'
import { Footer } from './footer/footer'
import { BottomNav } from './bottom-nav/bottom-nav'

export function DashboardLayout({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  const { isCollapsed, setCollapsed } = useSidebar()
  const pathname = usePathname()
  const isAssistant = isAssistantRoute(pathname)

  useBodyClass('demo1 sidebar-fixed header-fixed')
  useBodyClass(isCollapsed ? 'sidebar-collapse' : '')

  // جمع‌کردن سایدبار هنگام ورود به دستیار و برگرداندن وضعیت قبلی هنگام خروج.
  // (از `assistant-client.tsx` به این‌جا منتقل شد — تصمیمِ «این روت چه شکلی
  // است» مال پوسته است، نه صفحه.) `isCollapsed` در localStorage پایدار است ⇒
  // با reload داخل دستیار «جمع» خوانده می‌شود؛ نشانگر localStorage می‌گوید
  // جمع‌شدن کارِ خودِ دستیار بوده تا خروج باز هم منو را باز کند (cdc2d770).
  useEffect(() => {
    const KEY = 'vy-assistant-collapsed'
    if (!isAssistant) {
      // خروج با بارگذاری کامل صفحه (لینک مستقیم، reload، تب تازه) cleanup را اجرا نمی‌کند ⇒ این‌جا جبران
      if (localStorage.getItem(KEY) === '1') {
        localStorage.removeItem(KEY)
        setCollapsed(false)
      }
      return
    }
    const forced = localStorage.getItem(KEY) === '1' || !useSidebar.getState().isCollapsed
    if (forced) {
      localStorage.setItem(KEY, '1')
      setCollapsed(true)
    }
    return () => {
      if (forced) {
        localStorage.removeItem(KEY)
        setCollapsed(false)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAssistant])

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
      {/* ستون دوم — فقط روت دستیار، فقط دسکتاپ (موبایل: کشوی هدر) */}
      {!isMobile && isAssistant && <AssistantChatsColumn />}
      <div className="wrapper flex grow flex-col">
        <Header />
        {/* pb-24: جا برای نوار پایین شناور (h-13 دکمه‌ی مرکزی + margin) تا محتوا زیرش گم نشود؛
            فقط زیر lg چون خودِ BottomNav هم فقط زیر lg رندر می‌شود. */}
        <main className="grow pt-5 pb-24 lg:pb-0" role="content">
          {children}
        </main>
        <Footer />
      </div>
      <BottomNav />
    </>
  )
}
