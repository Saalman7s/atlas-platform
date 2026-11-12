// Source: apps/etebar/components/layouts/bottom-nav/bottom-nav.tsx
// (و الگوی اصلی: apps/vakil-yar/components/layouts/bottom-nav/bottom-nav.tsx)
//
// نوار ناوبری شیشه‌ای پایین موبایل/تبلت (`lg:hidden`) — نماینده‌ی شهر روی تبلت کار می‌کند
// (کارت ۹). تفاوت با مرجع: کلید «سامانه اعتبار» و «خرید سهام» حذف شدند؛ کنشِ اصلیِ وسط
// برحسب نقش عوض می‌شود (ت۹) تا پرکاربردترین صفحه‌ی هر نقش یک لمس فاصله داشته باشد.
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu as MenuIcon } from 'lucide-react'
import type { Role } from '@prisma/barname-client'
import { KeenIcon, Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { useCurrentUser } from '../hooks/use-current-user'
import { SidebarMenu } from '../sidebar/sidebar-menu'

const ITEM = 'relative flex flex-1 flex-col items-center justify-center gap-1 py-2'
const LABEL = 'relative z-10 text-[10.5px] font-medium transition-colors'

type NavTarget = { title: string; path: string; icon: string }

/** کنشِ اصلیِ هر نقش — همان صفحه‌ای که ت۹ خانه‌ی آن نقش می‌داند */
const PRIMARY_ACTION: Record<Role, NavTarget> = {
  SYSTEM_ADMIN: { title: 'داشبورد', path: '/dashboard/overview', icon: 'home-2' },
  HQ_EXPERT: { title: 'بارنامه‌ها', path: '/dashboard/waybills', icon: 'document' },
  ISSUER: { title: 'صدور', path: '/dashboard/issue', icon: 'notepad-edit' },
  CITY_AGENT: { title: 'توزیع امروز', path: '/dashboard/distribution', icon: 'delivery' },
}

const WAYBILL_LIST_ROLES: Role[] = ['SYSTEM_ADMIN', 'HQ_EXPERT', 'ISSUER']

export function BottomNav() {
  const pathname = usePathname()
  const { user } = useCurrentUser()
  const role = user?.role
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsMenuOpen(false)
  }

  const primary = role ? PRIMARY_ACTION[role] : null
  const showWaybills = !!role && WAYBILL_LIST_ROLES.includes(role) && primary?.path !== '/dashboard/waybills'

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + '/')

  const renderLink = (key: string, title: string, path: string, icon: string, exact = false) => {
    const active = exact ? pathname === path : isActive(path)
    return (
      <Link key={key} href={path} className={ITEM}>
        {active && <span className="absolute inset-1 animate-in fade-in zoom-in-95 rounded-xl bg-primary/10 duration-200" />}
        <KeenIcon icon={icon} className={cn('relative z-10 text-lg transition-colors', active ? 'text-primary' : 'text-muted-foreground')} />
        <span className={cn(LABEL, active ? 'text-primary' : 'text-muted-foreground')}>{title}</span>
      </Link>
    )
  }

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-20 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-3 mb-3 flex items-center rounded-2xl border border-border/60 bg-background/70 shadow-lg shadow-black/5 backdrop-blur-xl supports-backdrop-filter:bg-background/60">
          <button type="button" onClick={() => setIsMenuOpen(true)} className={ITEM}>
            <MenuIcon className="size-5 text-muted-foreground" />
            <span className={cn(LABEL, 'text-muted-foreground')}>منو</span>
          </button>

          {renderLink('home', 'پیشخوان', '/', 'home-3', true)}

          {primary && (
            <div className="flex flex-1 items-center justify-center">
              <Link
                href={primary.path}
                aria-label={primary.title}
                className="-mt-6 flex flex-col items-center gap-1 active:scale-95 transition-transform"
              >
                <span className="flex size-13 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30">
                  <KeenIcon icon={primary.icon} className="text-2xl" />
                </span>
                <span className={cn(LABEL, isActive(primary.path) ? 'text-primary' : 'text-muted-foreground')}>
                  {primary.title}
                </span>
              </Link>
            </div>
          )}

          {showWaybills && renderLink('waybills', 'بارنامه‌ها', '/dashboard/waybills', 'document')}
        </div>
      </nav>

      <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <SheetContent className="p-0 gap-0 w-[275px]" side="left" close={false}>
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
