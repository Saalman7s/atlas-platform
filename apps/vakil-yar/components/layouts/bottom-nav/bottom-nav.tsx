'use client'

// نوار ناوبری پایین موبایل — الگو از
// /home/saeed/projects/shaback/frontend/app/components/layouts/main/components/bottom-nav.tsx
// اقتباس شده (بند ۶ سند docs/vakil-yar/features/landing-and-mobile-nav.md)، نه کپی
// کورکورانه: قفل اشتراک منقضی (isSubscriptionExpired) و i18n با react-i18next حذف شدند —
// اشتراک/پرداخت اسپرینت ۲ است و این اپ برای این متن‌ها i18n ندارد.
//
// انیمیشن قرص فعال با `layoutId` مشترک framer-motion پیاده نشد — `motion` در
// package.json این اپ نیست (فقط وابستگی گذرای @atlas/ui است و node-linker=isolated
// این مونوریپو import مستقیمش را در build می‌شکند، رجوع به بند ۶ سند). به‌جایش از
// `tw-animate-css` (از قبل در globals.css ایمپورت‌شده) برای پاپ‌این نرم پس‌زمینه‌ی
// آیتم فعال استفاده شد — بدون افزودن وابستگی جدید یا لمس pnpm-lock.yaml مشترک.
//
// گیت قابلیت: دقیقاً همان منطق sidebar-menu.tsx خط ۸۸-۹۲ (`roles`+`permissions` با
// `.some()`) این‌جا کپی شده — چون آیتم‌های این فایل با آیتم‌های config/menu.ts یکی
// نیستند (این‌جا شامل «پرونده‌ی جدید» به‌عنوان یک اکشن است، نه یک صفحه)، تابع کپی شد
// نه خودِ آرایه‌ی MenuItem.
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu as MenuIcon } from 'lucide-react'
import { KeenIcon, Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@atlas/ui'
import { useCurrentUser } from '@/hooks/use-current-user'
import { cn } from '@/lib/utils'
import { SidebarMenu } from '../sidebar/sidebar-menu'

interface NavItem {
  key: string
  title: string
  path: string
  icon: string
  /** گیت قابلیت — هر کدام کافی است (OR)، دقیقاً معنای `.some()` در sidebar-menu.tsx */
  permissions?: string[]
}

// «داشبورد» و «پرونده‌ها» بدون گیت — دقیقاً مثل سایدبار: آیتم منوی «پرونده‌ها»
// (lib/modules/case/menu.ts) هم permissions ندارد.
const BEFORE_ITEMS: NavItem[] = [
  { key: 'dashboard', title: 'داشبورد', path: '/dashboard', icon: 'home-2' },
  { key: 'cases', title: 'پرونده‌ها', path: '/dashboard/cases', icon: 'briefcase' },
]

// همان گیت آیتم «تقویم وکیل» در config/menu.ts (`permissions: ['session.view']`)
const AFTER_ITEMS: NavItem[] = [
  { key: 'calendar', title: 'تقویم', path: '/dashboard/calendar', icon: 'calendar', permissions: ['session.view'] },
]

// دکمه‌ی مرکزی «پرونده‌ی جدید» — دقیقاً همان دو قابلیتی که دکمه‌ی «ثبت پرونده»ی
// app/dashboard/cases/page.tsx با آن‌ها canCreate را محاسبه می‌کند (`case.manage.own`
// یا `case.assign`) — کارآموز/مستقل با پرونده‌ی شخصی یا سرپرست با تخصیص، هر دو باید
// این دکمه را ببینند؛ منشی (STAFF) بدون هیچ‌کدام نباید.
const CENTER_ITEM: NavItem = {
  key: 'new-case',
  title: 'پرونده‌ی جدید',
  path: '/dashboard/cases',
  icon: 'plus',
  permissions: ['case.manage.own', 'case.assign'],
}

export function BottomNav() {
  const pathname = usePathname()
  const { user } = useCurrentUser()
  const [isMoreOpen, setIsMoreOpen] = useState(false)

  // کپی عیناً از sidebar-menu.tsx خط ۸۸-۹۲ — can() سرور/async است و برای STAFF به
  // دیتابیس می‌زند؛ این‌جا کامپوننت کلاینت است، پس روی user.capabilities (از سشن،
  // lib/auth.ts هنگام لاگین محاسبه‌شده) چک همگام انجام می‌شود.
  const canSeeItem = (item: NavItem): boolean => {
    if (item.permissions?.length && !item.permissions.some((p) => user?.capabilities?.includes(p))) return false
    return true
  }

  // «/dashboard» را عمداً exact-match نگه می‌داریم، نه prefix — وگرنه چون همه‌ی
  // مسیرهای داشبورد با همین رشته شروع می‌شوند، آیتم «داشبورد» همیشه هم‌زمان با آیتم
  // واقعاً فعال، پررنگ می‌ماند.
  const isActive = (path: string): boolean =>
    path === '/dashboard' ? pathname === path : pathname === path || pathname.startsWith(path + '/')

  const visibleBefore = BEFORE_ITEMS.filter(canSeeItem)
  const visibleAfter = AFTER_ITEMS.filter(canSeeItem)
  const showCenter = canSeeItem(CENTER_ITEM)

  const renderItem = (item: NavItem) => {
    const active = isActive(item.path)
    return (
      <Link
        key={item.key}
        href={item.path}
        className="relative flex flex-1 flex-col items-center justify-center gap-1 py-2"
      >
        {active && (
          <span className="absolute inset-1 animate-in fade-in zoom-in-95 rounded-xl bg-primary/10 duration-200" />
        )}
        <KeenIcon
          icon={item.icon}
          className={cn('relative z-10 text-lg transition-colors', active ? 'text-primary' : 'text-muted-foreground')}
        />
        <span
          className={cn(
            'relative z-10 text-[10.5px] font-medium transition-colors',
            active ? 'text-primary' : 'text-muted-foreground'
          )}
        >
          {item.title}
        </span>
      </Link>
    )
  }

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-20 lg:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-3 mb-3 flex items-center rounded-2xl border border-border/60 bg-background/70 shadow-lg shadow-black/5 backdrop-blur-xl supports-backdrop-filter:bg-background/60">
          {visibleBefore.map(renderItem)}

          {showCenter && (
            <div className="flex flex-1 items-center justify-center">
              <Link
                href={CENTER_ITEM.path}
                aria-label={CENTER_ITEM.title}
                className="-mt-6 flex size-13 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform active:scale-95"
              >
                <KeenIcon icon={CENTER_ITEM.icon} className="text-2xl" />
              </Link>
            </div>
          )}

          {visibleAfter.map(renderItem)}

          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            className="relative flex flex-1 flex-col items-center justify-center gap-1 py-2"
          >
            <MenuIcon className="size-5 text-muted-foreground" />
            <span className="text-[10.5px] font-medium text-muted-foreground">بیشتر</span>
          </button>
        </div>
      </nav>

      <Sheet open={isMoreOpen} onOpenChange={setIsMoreOpen}>
        <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
          <SheetHeader className="p-0 space-y-0">
            <SheetTitle className="sr-only">منوی ناوبری</SheetTitle>
          </SheetHeader>
          <SheetBody className="overflow-y-auto p-0">
            <SidebarMenu />
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  )
}
