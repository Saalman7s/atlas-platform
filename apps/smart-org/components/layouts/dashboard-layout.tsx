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
//
// کارت ۵۲ / م‌۱ — این فایل حالا دو پوسته دارد و با یک شرطِ صریح بینشان
// انتخاب می‌کند:
//  • `Demo1Shell`   — سایدبار + هدر + فوتر (هر `/dashboard/**` ی دیگر)
//  • `WorkshopShell` — کارگاهِ تمام‌صفحه (`/dashboard/chat/**`): سایدبار و هدر
//    اصلاً **رندر نمی‌شوند** (نه `hidden`، نه `display:none`) و کلاس‌های
//    `demo1`/`sidebar-fixed`/`header-fixed` هم روی `<body>` نمی‌نشینند — جای
//    سایدبار را ریلِ سشن‌ها می‌گیرد.
// دو کامپوننتِ جدا (نه یک `return` ی شرطی داخل یک کامپوننت) چون hookها باید
// بی‌قید صدا زده شوند؛ این‌طور `useBodyClass`/`useSidebar`/`useEffect` ی دمو۱
// در مسیر کارگاه اصلاً وجود ندارند و cleanup ی `useBodyClass` هم موقعِ عبور
// از یک پوسته به آن یکی کلاس‌ها را از `<body>` برمی‌دارد.
// 🔴 `config/settings.config.ts` و `hooks/use-sidebar.ts` یک خط هم عوض نشدند —
// آن‌ها مالِ کل پلتفرم‌اند.
'use client'

import { ReactNode, useEffect } from 'react'
import { useIsMobile } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useBodyClass } from '@/hooks/use-body-class'
import { APP_SETTINGS } from '@/config/settings.config'
import { Sidebar } from './sidebar/sidebar'
import { Header } from './header/header'
import { Footer } from './footer/footer'
import { isWorkshopRoute } from './workshop-route'
import { ChatTitleProvider } from './chat-title-context'

// تابعِ تصمیم کنارِ این فایل زندگی می‌کند (`workshop-route.ts`) تا تستِ واحدش
// درختِ React را بار نکند؛ اینجا دوباره export می‌شود تا مصرف‌کننده یک جا را
// بشناسد.
export { isWorkshopRoute, WORKSHOP_ROOT } from './workshop-route'

export function DashboardLayout({ children }: { children: ReactNode }) {
  // تصمیم سعید ۱۴۰۵/۰۸/۱۴: پوسته‌ی اصلی همه‌جا.
  // `WorkshopShell` و `isWorkshopRoute` حذف نشده‌اند؛ در آینده بازمی‌گردند.
  return <Demo1Shell>{children}</Demo1Shell>
}

/**
 * پوسته‌ی کارگاه: هیچ chrome ی. فقط یک ستونِ تمام‌ارتفاع که `min-h-0` دارد تا
 * ستون‌های داخلی (ریل / رشته / پنل) بتوانند خودشان اسکرول بگیرند.
 * `<body>` در `app/layout.tsx` کلاس `flex h-full` دارد، پس `grow` کافی است و
 * ارتفاعِ ثابت (`h-dvh`) هم برای مرورگرهایی که `h-full` ی body را به ارتفاعِ
 * viewport نمی‌رسانند گذاشته شده.
 */
function WorkshopShell({ children }: { children: ReactNode }) {
  return <div className="flex h-dvh min-h-0 w-full grow flex-col overflow-hidden">{children}</div>
}

function Demo1Shell({ children }: { children: ReactNode }) {
  // موبایل واقعی: < 768px (md ی Tailwind)
  const isMobile = useIsMobile(768)
  // تبلت: 768–1023px — سایدبار ثابت کنار محتوا، قابل پنهان‌کردن با دکمه
  // دسکتاپ: ≥ 1024px — سایدبار ثابت کنار محتوا، قابل collapse به ۸۰px
  const isBelowLg = useIsMobile(1024)
  const isTablet = !isMobile && isBelowLg        // 768–1023px
  const { isCollapsed, toggleCollapse, isOpen } = useSidebar()

  // سایدبار: روی دسکتاپ همیشه نمایش داده می‌شود؛ روی تبلت فقط وقتی isOpen=true.
  // حالت کشو فقط برای موبایل (< 768px) است — در Header مدیریت می‌شود.
  const showSidebar = !isMobile && (!isBelowLg || isOpen)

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
  // sidebar-collapse: demo1.css این را روی دسکتاپ (lg+) برای collapse به ۸۰px
  // استفاده می‌کند. روی تبلت، collapse از طریق isOpen مدیریت می‌شود (نه این class).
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

  // تبلت: padding-inline-start ی wrapper را مستقیم از طریق inline style می‌دهیم،
  // چون demo1.css این قانون را فقط در @media (min-width: lg) اعمال می‌کند.
  // روی دسکتاپ (lg+): demo1.css با !important بر inline style غالب است — بی‌تداخل.
  // روی موبایل: sidebar وجود ندارد — padding صفر است.
  const wrapperTabletStyle =
    isTablet && isOpen
      ? ({ paddingInlineStart: '280px' } as React.CSSProperties)
      : undefined

  return (
    // SMO-M28: ChatTitleProvider دور کل پوسته می‌نشیند تا Header (که در درخت
    // بالاتر از صفحه‌ی چت است) بتواند نام سشن انتخاب‌شده را از context بخواند.
    <ChatTitleProvider>
      {showSidebar && <Sidebar />}
      <div className="wrapper flex grow flex-col" style={wrapperTabletStyle}>
        <Header />
        <main className="grow pt-5">{children}</main>
        <Footer />
      </div>
    </ChatTitleProvider>
  )
}
