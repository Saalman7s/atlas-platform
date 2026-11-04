'use client'
// طرح دو‌ستونه‌ی ClickUp (SMO-M27) — الگو از demo4/components/sidebar.tsx.
// تفاوت با الگو:
//  ۱) کلاس `sidebar` حفظ شده تا demo1.css (width/collapse) همچنان کار کند.
//  ۲) `breakpoint="md"`: موضع‌دهی از md+ (نه lg+) — مثل بقیه‌ی اپ.
//  ۳) `dark`: پوسته‌ی تیره روی سایدبار (مثل CoreSidebar).
//  ۴) CoreSidebar/SidebarMenu دیگر نیست — لوگو و آیتم‌ها در IconNav هستند.
//  ۵) SidebarChats با forceShow={true}: کنترل نمایش/پنهان توسط والد است.
//  ۶) روی موبایل (<768px): سایدبار مخفی است — header.tsx کشوی Sheet را مدیریت
//     می‌کند (SidebarMenu + SidebarChats درون Sheet، دست‌نخورده).
import { useSidebar } from '@/hooks/use-sidebar'
import { IconNav } from './icon-nav'
import { SidebarChats } from './sidebar-chats'

export function Sidebar() {
  const { isCollapsed } = useSidebar()

  return (
    // کلاس `sidebar`: قلاب demo1.css برای width/collapse
    // md:fixed … lg:top-0: موضع‌دهی تبلت (زیر هدر) و دسکتاپ (بالای صفحه)
    // dark: پوسته‌ی تیره یکپارچه با بقیه‌ی سایدبارهای اپ
    <div className="sidebar bg-background dark md:fixed md:bottom-0 md:z-20 md:flex md:top-[var(--header-height)] lg:top-0 items-stretch shrink-0">
      {/* ستون باریک آیکن‌ها — RTL: اولین فرزند = راست‌ترین */}
      <IconNav />

      {/* ستون ثانویه: فهرست مدیرهای هوشمند
          در حالت collapse پنهان می‌شود (فقط ستون آیکن باقی می‌ماند).
          border-e = border-inline-end: در RTL این خط در سمت چپ ستون است. */}
      {!isCollapsed && (
        <div className="flex min-h-0 flex-1 flex-col border-e border-border overflow-hidden">
          <SidebarChats forceShow />
        </div>
      )}
    </div>
  )
}
