'use client'

// نوار ناوبری شیشه‌ای پایین موبایل — الگو: apps/vakil-yar/components/layouts/bottom-nav/bottom-nav.tsx
// (و apps/shaback). فقط موبایل/تبلت (`lg:hidden`)؛ منو از سمت start (راست در RTL) باز می‌شود.
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Hourglass, Menu as MenuIcon } from 'lucide-react'
import { KeenIcon, Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useCreditModuleEnabled } from '@/components/providers/credit-module-provider'
import { SidebarMenu } from '../sidebar/sidebar-menu'

const ITEM = 'relative flex flex-1 flex-col items-center justify-center gap-1 py-2'
const LABEL = 'relative z-10 text-[10.5px] font-medium transition-colors'

export function BottomNav() {
  const pathname = usePathname()
  const { user } = useCurrentUser()
  const creditEnabled = useCreditModuleEnabled()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsMenuOpen(false)
  }

  const role = user?.role
  // «خرید سهام» فقط برای پنل شخصی (پرسنل) معنا دارد
  const showBuy = role === 'PERSONNEL'
  // سامانه اعتبار: کلید خاموش یا پنل شخصی ⇒ «به‌زودی» (همان منطق منوی کناری)
  const creditLocked = !creditEnabled || role === 'PERSONNEL'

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

          {renderLink('home', 'خانه', '/', 'home-3', true)}

          {showBuy && (
            <div className="flex flex-1 items-center justify-center">
              <Link
                href="/dashboard/my-shares"
                aria-label="سهام من"
                className="-mt-6 flex flex-col items-center gap-1 active:scale-95 transition-transform"
              >
                <span className="flex size-13 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30">
                  <KeenIcon icon="chart-pie-3" className="text-2xl" />
                </span>
                <span className={cn(LABEL, isActive('/dashboard/my-shares') ? 'text-primary' : 'text-muted-foreground')}>سهام من</span>
              </Link>
            </div>
          )}

          {renderLink('dashboard', 'داشبورد', '/dashboard/overview', 'element-11')}

          {creditLocked ? (
            <span className={cn(ITEM, 'cursor-not-allowed opacity-60')} aria-disabled="true">
              <Hourglass className="relative z-10 size-[18px] text-muted-foreground" />
              <span className={cn(LABEL, 'text-muted-foreground')}>اعتبار (به‌زودی)</span>
            </span>
          ) : (
            renderLink('credit', 'اعتبار', '/dashboard/credits', 'wallet')
          )}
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
