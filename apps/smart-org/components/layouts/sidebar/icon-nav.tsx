'use client'
// ستون باریک آیکن‌ها — طرح دو‌ستونه‌ی ClickUp (SMO-M27).
// الگو از vendor/metronic/.../demo4/components/sidebar-primary.tsx:
//   یک ستون ثابت ۷۰px با آیکن‌های بزرگ و برچسب کوچک زیر هر آیکن.
// تفاوت‌ها با demo4:
//  ۱) KeenIcon به‌جای lucide (سازگار با بقیه‌ی اپ)
//  ۲) آیتم‌های «به‌زودی» غیرفعال با برچسب (الگو: sidebar-menu.tsx)
//  ۳) «بیشتر» با DropdownMenu از @atlas/ui (نه DropdownMenuPortal)
//  ۴) دکمه‌ی collapse/expand در پایین ستون
//  ۵) لوگو روی `sidebar-header` برای هم‌راستایی با هدر روی دسکتاپ
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronFirst } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  KeenIcon,
} from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  icon: string
  href?: string
  soon?: boolean
}

// آیتم‌های اصلی (بالای ستون)
const TOP_ITEMS: NavItem[] = [
  { label: 'مدیرها',      icon: 'technology-2',           href: '/dashboard/chat' },
  { label: 'پیشخوان',     icon: 'home-2',        href: '/dashboard/overview' },
  { label: 'اسناد',       icon: 'document',      soon: true },
  { label: 'چت',          icon: 'message-text',  soon: true },
  { label: 'زمان‌بندی',   icon: 'timer',         soon: true },
  { label: 'تقویم',       icon: 'calendar-2',    soon: true },
]

// آیتم‌های زیر منوی «بیشتر»
const MORE_ITEMS: NavItem[] = [
  { label: 'کاربران',         icon: 'users',          href: '/dashboard/users' },
  { label: 'چارت سازمانی',   icon: 'chart-line-up',  href: '/dashboard/org-chart' },
]

/** آیا pathname با href تطابق دارد (مطابق الگوی sidebar-menu.tsx) */
function matchHref(href: string, pathname: string): boolean {
  return href === pathname || (href.length > 1 && pathname.startsWith(href))
}

// ---- یک آیتم ناوبری -------------------------------------------------------
function NavButton({
  item,
  active,
}: {
  item: NavItem
  active: boolean
}) {
  if (item.soon) {
    return (
      <div className="flex w-full justify-center">
        <span
          className={cn(
            'relative flex w-14 flex-col items-center gap-1 rounded-lg py-1.5 cursor-default text-muted-foreground/50'
          )}
          aria-disabled="true"
        >
          <KeenIcon icon={item.icon} className="text-xl leading-none" />
          <span className="text-[9px] font-medium leading-tight">{item.label}</span>
          <span className="absolute -right-1 -top-1 rounded-full bg-secondary text-[7px] font-semibold px-1.5 py-0.5 text-secondary-foreground">
            به‌زودی
          </span>
        </span>
      </div>
    )
  }

  const inner = (
    <span
      className={cn(
        'flex w-14 flex-col items-center gap-1 rounded-lg py-1.5 transition-colors',
        active
          ? 'bg-primary/10 text-primary'
          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
      )}
    >
      <KeenIcon icon={item.icon} className="text-xl leading-none" />
      <span className="text-[9px] font-medium leading-tight">{item.label}</span>
    </span>
  )

  return (
    <Link href={item.href!} className="flex w-full justify-center" aria-label={item.label}>
      {inner}
    </Link>
  )
}

// ---- ستون آیکن اصلی -------------------------------------------------------
export function IconNav() {
  const pathname = usePathname()
  const { isCollapsed, toggleCollapse } = useSidebar()

  const isMoreActive = MORE_ITEMS.some((item) => item.href && matchHref(item.href, pathname))

  return (
    <div className="flex w-[70px] shrink-0 flex-col items-center gap-0.5 pb-3">
      {/* لوگو — sidebar-header برای هم‌راستایی با هدر روی دسکتاپ (demo1.css) */}
      <div className="sidebar-header hidden shrink-0 items-center justify-center md:flex">
        <Link href="/dashboard" aria-label="صفحه‌ی اصلی">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/brand/logo.png"
            alt="لوگو"
            width={30}
            height={30}
            className="rounded-md object-contain"
          />
        </Link>
      </div>

      {/* آیتم‌های اصلی */}
      <div className="flex flex-1 flex-col items-center gap-0.5 overflow-y-auto px-1 pt-2">
        {TOP_ITEMS.map((item) => (
          <NavButton
            key={item.label}
            item={item}
            active={!!(item.href && matchHref(item.href, pathname))}
          />
        ))}
      </div>

      {/* «بیشتر» — پایین ستون */}
      <div className="flex shrink-0 flex-col items-center gap-1 px-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="بیشتر"
              className={cn(
                'flex w-14 flex-col items-center gap-1 rounded-lg py-1.5 transition-colors',
                isMoreActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
              )}
            >
              <KeenIcon icon="more-2" className="text-xl leading-none" />
              <span className="text-[9px] font-medium leading-tight">بیشتر</span>
            </button>
          </DropdownMenuTrigger>
          {/* side="left": در RTL سمت چپ = به سمت محتوا */}
          <DropdownMenuContent side="left" align="end" className="w-44">
            {MORE_ITEMS.map((item) => (
              <DropdownMenuItem key={item.label} asChild>
                <Link href={item.href!} className="flex items-center gap-2">
                  <KeenIcon icon={item.icon} className="text-base" />
                  {item.label}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* دکمه‌ی collapse/expand
            RTL: collapsed → ‹ (نشانه‌ی باز کردن به چپ) ✓
            RTL: expanded  → › (rotate-180، نشانه‌ی بستن به راست) ✓ */}
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'باز کردن سایدبار' : 'بستن سایدبار'}
          className="flex size-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronFirst
            className={cn('size-3.5 transition-transform', !isCollapsed && 'rotate-180')}
          />
        </button>
      </div>
    </div>
  )
}
