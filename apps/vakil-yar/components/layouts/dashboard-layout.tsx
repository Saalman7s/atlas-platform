// Source: apps/etebar/components/layouts/dashboard-layout.tsx
//
// VKL-M11/3c (تصمیم سعید) — سایدبار مشکی demo1 همه‌جا دست‌نخورده می‌ماند. روی
// روت دستیار (`/dashboard/assistant`) فقط دو چیز فرق می‌کند:
//  ۱) سایدبار به حالتِ جمع‌شده‌ی خودِ demo1 می‌رود (ستون آیکون‌ها — شکلی که
//     عملاً همان ستون آیکونی demo4 است). کلیدِ خودش هنوز بازش می‌کند.
//  ۲) کنارش ستون دوم اضافه می‌شود: فهرست گفت‌وگوها
//     (`sidebar/assistant-chats-column.tsx`، پورت از ستون دومِ سازمان هوشمند).
// قابِ محتوا به اندازه‌ی همان ستون دوم جابه‌جا می‌شود. CSS ی demo1
// (`styles/metronic/demo1.css` خطوط ۵۶–۶۲) `padding-inline-start` ی `.wrapper` و
// `inset-inline-start` ی هدر را با `!important` از `--sidebar-width` می‌نویسد، پس
// جابه‌جایی با utility ی important (`lg:ps-[...]!`) انجام می‌شود، نه با عوض‌کردن
// خودِ `--sidebar-width` — آن متغیر عرضِ خودِ سایدبار هم هست و عوض‌کردنش سایدبار
// مشکی را پهن می‌کرد. calc روی `var(--sidebar-width)` سوار است تا باز کردنِ
// دستیِ سایدبار هم درست بنشیند (reference_metronic_layout_gotchas: CSS ی قالب
// در لایه‌ی components است و utility ی هم‌تراز important لازم دارد).
'use client'

import { ReactNode, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useIsMobile } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useBodyClass } from '@/hooks/use-body-class'
import { cn } from '@/lib/utils'
import { Sidebar } from './sidebar/sidebar'
import { AssistantChatsColumn } from './sidebar/assistant-chats-column'
import { isAssistantRoute } from './assistant-route'
import { Header } from './header/header'
import { Footer } from './footer/footer'
import { BottomNav } from './bottom-nav/bottom-nav'

/** جابه‌جایی قاب محتوا روی روت دستیار: عرض ستون دوم (۲۸۰px) + خودِ سایدبار. */
const ASSISTANT_FRAME_OFFSET = 'lg:ps-[calc(var(--sidebar-width)+280px)]!'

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
    if (!isAssistant) return
    const KEY = 'vy-assistant-collapsed'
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
      <div className={cn('wrapper flex grow flex-col', isAssistant && ASSISTANT_FRAME_OFFSET)}>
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
