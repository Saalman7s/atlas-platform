// SMO-M36/B: since Layout 4 this accordion is rendered nowhere — the old
// mobile drawer was its last host, and the drawer now shows the same icon
// column + secondary column as the desktop sidebar. Its links live in
// `icon-nav.tsx` (پیشخوان، مدیرها، «بیشتر» ⇒ کاربران / چارت / درباره).
// Kept, not deleted: it is the only place `config/menu.ts`'s `roles` /
// `requires` gate is implemented, and demo4's secondary column renders a menu
// of exactly this shape (`sidebar-menu-default.tsx`) if a section ever needs one.
// Source: apps/mizban/components/layouts/sidebar/sidebar-menu.tsx
// (که خودش از apps/etebar و در نهایت از
//  vendor/metronic/metronic-tailwind-react-demos/app/components/partials/sidebar
//  می‌آید — الگوی AccordionMenu ی دمو۱.)
//
// تفاوت‌ها با میزبان، همه عمدی:
//  ۱) گیت نقش با مدل همین اپ کار می‌کند: `Membership.role` (WorkspaceRole) و
//     `PlatformAdmin`، نه ستون تخت `user.role` و نه `item.modules` ی میزبان —
//     لایه‌ی permission این اپ (کارت ۷، `lib/authz/**`) هنوز وجود ندارد، پس
//     `item.permissions` فعلاً فقط اعلام می‌شود و اعمال نمی‌شود (TODO زیر).
//  ۲) `item.disabled` و `item.separator` ی `config/menu.ts` واقعاً پیاده شده‌اند؛
//     در میزبان تایپ داشتند ولی رندر نمی‌شدند.
'use client'

import { JSX, useCallback, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Info } from 'lucide-react'
import {
  AccordionMenu,
  AccordionMenuClassNames,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuLabel,
  AccordionMenuSeparator,
  AccordionMenuSub,
  AccordionMenuSubContent,
  AccordionMenuSubTrigger,
  Badge,
  KeenIcon,
} from '@atlas/ui'
import { sidebarMenu, type MenuItem } from '@/config/menu'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useConsoleAccess } from '@/components/layouts/console-access-context'
import { cn } from '@/lib/utils'
import { AboutDialog } from './about-dialog'

const classNames: AccordionMenuClassNames = {
  root: 'lg:ps-1 space-y-3',
  group: 'gap-px',
  label: 'uppercase text-xs font-medium text-muted-foreground/70 pt-2.25 pb-px',
  separator: '',
  item: 'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
  sub: '',
  subTrigger:
    'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
  subContent: 'py-0',
  indicator: '',
}

export function SidebarMenu() {
  const pathname = usePathname()
  const { user } = useCurrentUser()
  const [aboutOpen, setAboutOpen] = useState(false)
  // کارت ۶۶: نمایش آیتم کنسول از سرور (DB + scopeFor) می‌آید — نقش در کلاینت
  // حدس زده نمی‌شود. ConsoleAccessProvider در app/dashboard/layout.tsx مقدار را
  // تنظیم می‌کند. 🔴 نه JWT، نه مقایسه‌ی role === 'OWNER'.
  const showConsole = useConsoleAccess()

  const matchPath = useCallback(
    (path: string): boolean =>
      path === pathname || (path.length > 1 && pathname.startsWith(path)),
    [pathname],
  )

  // نقش از Membership می‌آید (lib/auth.ts). کاربر مدیریت پلتفرم عضو هیچ محیط
  // کاری نیست و `role` ندارد — ولی باید همه‌ی آیتم‌ها را ببیند.
  const canSeeItem = (item: MenuItem): boolean => {
    // کارت ۶۶: آیتم کنسول — فقط وقتی سرور اجازه داده.
    if (item.requires === 'console' && !showConsole) return false
    if (item.roles?.length) {
      if (user?.isPlatformAdmin) return true
      return item.roles.includes(user?.role ?? '')
    }
    // TODO: `item.permissions` — گیت دسترسی ریز، وقتی `lib/authz/**` (کارت ۷)
    // فرود آمد. تا آن‌وقت آیتمی که فقط `permissions` دارد مخفی نمی‌شود، چون
    // یک گیت دوم کنار نقش یعنی دیر یا زود این دو از هم واگرا می‌شوند.
    return true
  }

  const visible = (items: MenuItem[]): MenuItem[] => items.filter(canSeeItem)

  const buildMenu = (items: MenuItem[]): JSX.Element[] =>
    visible(items).map((item, index) => {
      if (item.separator) return <AccordionMenuSeparator key={index} />
      if (item.heading) return <AccordionMenuLabel key={index}>{item.heading}</AccordionMenuLabel>
      return buildItem(item, index)
    })

  const buildItem = (item: MenuItem, index: number): JSX.Element => {
    // کارت ۱۳: آیتم اکشن — نه لینک، نه disabled؛ یک دکمه‌ی کلیک‌پذیر
    if (item.action === 'about') {
      return (
        <AccordionMenuItem key={index} value={`action-about`} className="text-sm font-medium">
          <button
            type="button"
            className="flex items-center grow gap-2 w-full text-right"
            onClick={() => setAboutOpen(true)}
          >
            <Info className="text-base shrink-0 h-[1em] w-[1em]" />
            <span data-slot="accordion-menu-title" className="grow">
              {item.title}
            </span>
          </button>
        </AccordionMenuItem>
      )
    }

    if (item.children) {
      return (
        <AccordionMenuSub key={index} value={item.path || `root-${index}`}>
          <AccordionMenuSubTrigger className="text-sm font-medium flex items-center gap-2">
            {item.icon && <KeenIcon icon={item.icon} className="text-base shrink-0" />}
            <span data-slot="accordion-menu-title">{item.title}</span>
          </AccordionMenuSubTrigger>
          <AccordionMenuSubContent
            type="single"
            collapsible
            parentValue={item.path || `root-${index}`}
            className="ps-6"
          >
            <AccordionMenuGroup>
              {visible(item.children).map((child, ci) => (
                <AccordionMenuItem key={ci} value={child.path || ''} className="text-[13px]">
                  {renderLink(child, 'opacity-60')}
                </AccordionMenuItem>
              ))}
            </AccordionMenuGroup>
          </AccordionMenuSubContent>
        </AccordionMenuSub>
      )
    }

    return (
      <AccordionMenuItem key={index} value={item.path || ''} className="text-sm font-medium">
        {renderLink(item)}
      </AccordionMenuItem>
    )
  }

  // آیتم غیرفعال لینک نمی‌شود — در میزبان `disabled` بی‌اثر بود و کاربر روی
  // صفحه‌ی ساخته‌نشده کلیک می‌کرد.
  const renderLink = (item: MenuItem, iconClass?: string): JSX.Element => {
    const body = (
      <>
        {item.icon && (
          <KeenIcon icon={item.icon} className={cn('text-base shrink-0', iconClass)} />
        )}
        <span data-slot="accordion-menu-title" className="grow">
          {item.title}
        </span>
        {item.badge && (
          <Badge
            variant={item.badgeVariant === 'danger' ? 'destructive' : 'secondary'}
            className="ms-auto text-[10px] px-1 py-0"
          >
            {item.badge}
          </Badge>
        )}
      </>
    )

    if (item.disabled || !item.path) {
      return (
        <span className="flex items-center grow gap-2 cursor-not-allowed opacity-50" aria-disabled>
          {body}
        </span>
      )
    }

    return (
      <Link href={item.path} className="flex items-center grow gap-2">
        {body}
      </Link>
    )
  }

  return (
    <>
      <div className="kt-scrollable-y-hover flex grow shrink-0 py-5 px-5 lg:max-h-[calc(100vh-5.5rem)]">
        <AccordionMenu
          selectedValue={pathname}
          matchPath={matchPath}
          type="single"
          collapsible
          classNames={classNames}
        >
          {buildMenu(sidebarMenu)}
        </AccordionMenu>
      </div>
      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
    </>
  )
}
