'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/components/sidebar-primary.tsx
// (9.3.4 — 9.5.0 ships no demo4 components/).
//
// SMO-M36/B — the icon column brought back to upstream. SMO-M27 had turned it
// into a ClickUp-style column (56px tiles, a 9px label under every icon and a
// 7px «به‌زودی» pill) — the smallest type in the app and the opposite of the
// template. Upstream shape now: `w-[70px] gap-5 py-5 border-e border-input`,
// logo on top (lg only), `size-9` icon buttons with a tooltip, and the column
// foot holding the extra menus and the user avatar.
//
// Deliberate differences from upstream:
//  1) KeenIcon instead of lucide (the rest of the app's menus use KeenIcon).
//  2) Active state uses `data-active` instead of forcing `data-state="open"`:
//     the button is a Radix TooltipTrigger child, and Radix writes its own
//     `data-state` (closed / delayed-open) onto that same element.
//  3) The scrolling list is `min-h-0 grow overflow-y-auto` instead of a JS
//     height (`useViewport` + `getHeight` − 80px): same result, no resize
//     listener, no first-paint height of 0.
//  4) «به‌زودی» items stay, as disabled buttons whose tooltip says so
//     (upstream's disabled-item idiom is a «Soon» badge in the menu).
//  5) Foot: upstream's ChatSheet + AppsDropdownMenu slots carry this app's
//     «بیشتر» menu (users, org chart, about — the last was only reachable from
//     the old mobile drawer), the collapse toggle (kept from before, lg only),
//     then the user menu (`sidebar-user-menu.tsx`, ex-header).
//  6) Tooltips open `side="left"`: in RTL the content is to the left.
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  KeenIcon,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@atlas/ui'
import { branding } from '@/config/branding'
import { useSidebar } from '@/hooks/use-sidebar'
import { useCurrentUser } from '@/hooks/use-current-user'
import { cn } from '@/lib/utils'
import { AboutDialog } from './about-dialog'
import { SidebarUserMenu } from './sidebar-user-menu'

interface NavItem {
  label: string
  icon: string
  href?: string
  soon?: boolean
  /**
   * اگر مشخص شود، آیتم فقط برای این نقش‌ها نمایش داده می‌شود.
   * مدیران پلتفرم (`isPlatformAdmin`) همه‌ی آیتم‌ها را می‌بینند —
   * همان معنایی که `roles` در `config/menu.ts` دارد.
   */
  roles?: string[]
}

/** آیا کاربر جاری مجاز به دیدن این آیتم است (همان منطق `canSeeChild` در `sidebar.tsx`). */
function canSeeNavItem(
  item: NavItem,
  user: { isPlatformAdmin?: boolean; role?: string } | null | undefined,
): boolean {
  if (!item.roles?.length) return true
  if (user?.isPlatformAdmin) return true
  return item.roles.includes(user?.role ?? '')
}

// آیتم‌های اصلی (بالای ستون)
// ترتیب: ۱) پیشخوان، ۲) پروژه‌ها (role-gated)، ۳) اسناد، ۴) مدیرها، ۵–۶) «به‌زودی»
// fixes-SMO-M60: «پروژه‌ها» در اسلات ۲ جایگزین «مدیرها» شد؛ «مدیرها» به اسلات
// ۴ رفت (جای placeholder «چت» که حذف شد).
const TOP_ITEMS: NavItem[] = [
  { label: 'پیشخوان', icon: 'home-2', href: '/dashboard/overview' },
  { label: 'پروژه‌ها', icon: 'notepad', href: '/dashboard/projects', roles: ['OWNER', 'ADMIN', 'MANAGER', 'MEMBER'] },
  { label: 'اسناد', icon: 'document', soon: true },
  { label: 'مدیرها', icon: 'technology-2', href: '/dashboard/chat' },
  { label: 'زمان‌بندی', icon: 'timer', soon: true },
  { label: 'تقویم', icon: 'calendar-2', soon: true },
]

// آیتم‌های زیر منوی «بیشتر»
const MORE_ITEMS: NavItem[] = [
  { label: 'کاربران', icon: 'users', href: '/dashboard/users' },
  { label: 'چارت سازمانی', icon: 'chart-line-up', href: '/dashboard/org-chart' },
]

const SOON_LABEL = 'به‌زودی'

/** Upstream button classes (sidebar-primary.tsx), `data-state=open` ⇒ `data-active=true`. */
const ICON_BUTTON = cn(
  'shrink-0 rounded-md size-9',
  'data-[active=true]:bg-background data-[active=true]:border data-[active=true]:border-input data-[active=true]:text-primary',
  'hover:bg-background hover:border hover:border-input hover:text-primary',
)

/** Upstream foot-button classes. */
const FOOT_BUTTON = 'size-9 hover:bg-background hover:[&_i]:text-primary hover:[&_svg]:text-primary'

/** آیا pathname با href تطابق دارد (مطابق الگوی sidebar-menu.tsx) */
function matchHref(href: string, pathname: string): boolean {
  return href === pathname || (href.length > 1 && pathname.startsWith(href))
}

function NavButton({ item, active }: { item: NavItem; active: boolean }) {
  if (item.soon || !item.href) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {/* `aria-disabled` + no handler, not `disabled`: a disabled button
              fires no pointer events, so its tooltip would never open. */}
          <Button
            type="button"
            variant="ghost"
            mode="icon"
            aria-disabled="true"
            aria-label={`${item.label} — ${SOON_LABEL}`}
            className={cn(ICON_BUTTON, 'cursor-default opacity-50 hover:border-transparent hover:bg-transparent hover:text-inherit')}
          >
            <KeenIcon icon={item.icon} className="text-lg" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="left">{`${item.label} — ${SOON_LABEL}`}</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild variant="ghost" mode="icon" data-active={active} className={ICON_BUTTON}>
          <Link href={item.href} aria-label={item.label} aria-current={active ? 'page' : undefined}>
            <KeenIcon icon={item.icon} className="text-lg" />
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left">{item.label}</TooltipContent>
    </Tooltip>
  )
}

export function IconNav() {
  const pathname = usePathname()
  const { isCollapsed, toggleCollapse } = useSidebar()
  const { user } = useCurrentUser()
  const [aboutOpen, setAboutOpen] = useState(false)

  const visibleTopItems = TOP_ITEMS.filter((item) => canSeeNavItem(item, user))
  const isMoreActive = MORE_ITEMS.some((item) => item.href && matchHref(item.href, pathname))

  return (
    <TooltipProvider>
      <div className="flex flex-col items-stretch shrink-0 gap-5 py-5 w-[70px] border-e border-input">
        {/* Logo — upstream `hidden lg:flex`; a plain <img>, not next/image */}
        <div className="hidden lg:flex items-center justify-center shrink-0">
          <Link href="/dashboard" aria-label={branding.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={branding.logo} alt={branding.name} className="size-[30px] min-h-[30px] rounded-md object-contain" />
          </Link>
        </div>

        <div className="flex min-h-0 grow">
          <div className="kt-scrollable-y-hover flex min-h-0 grow flex-col gap-2.5 ps-4">
            {visibleTopItems.map((item) => (
              <NavButton
                key={item.label}
                item={item}
                active={!!(item.href && matchHref(item.href, pathname))}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 items-center shrink-0">
          {/* «بیشتر» — upstream AppsDropdownMenu slot */}
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    mode="icon"
                    aria-label="بیشتر"
                    data-active={isMoreActive}
                    className={cn(FOOT_BUTTON, 'data-[active=true]:bg-background data-[active=true]:text-primary')}
                  >
                    <KeenIcon icon="more-2" className="text-lg" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="left">بیشتر</TooltipContent>
            </Tooltip>
            {/* side="left": در RTL سمت چپ = به سمت محتوا */}
            <DropdownMenuContent side="left" align="end" className="w-48">
              {MORE_ITEMS.map((item) => (
                <DropdownMenuItem key={item.label} asChild>
                  <Link href={item.href!} className="flex items-center gap-2">
                    <KeenIcon icon={item.icon} className="text-base" />
                    {item.label}
                  </Link>
                </DropdownMenuItem>
              ))}
              {/* کارت ۱۳: «درباره» — اکشن، نه ناوبری */}
              <DropdownMenuItem onSelect={() => setAboutOpen(true)} className="flex items-center gap-2">
                <KeenIcon icon="information-2" className="text-base" />
                درباره‌ی سازمان هوشمند
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* collapse/expand — desktop only (the drawer has no collapsed state).
              RTL: collapsed → ‹ (open towards the content), expanded → › */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                mode="icon"
                onClick={toggleCollapse}
                aria-label={isCollapsed ? 'باز کردن سایدبار' : 'بستن سایدبار'}
                className={cn(FOOT_BUTTON, 'hidden lg:inline-flex')}
              >
                {/* SMO-M36/F: KeenIcon (Metronic HTML demo1's sidebar toggle `ki-black-left-line`) */}
                <KeenIcon icon="black-left-line" className={cn('text-base transition-transform', !isCollapsed && 'rotate-180')} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">{isCollapsed ? 'باز کردن سایدبار' : 'بستن سایدبار'}</TooltipContent>
          </Tooltip>

          <SidebarUserMenu />
        </div>
      </div>
      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
    </TooltipProvider>
  )
}
