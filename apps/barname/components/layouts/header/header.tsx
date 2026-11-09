// Source: apps/etebar/components/layouts/header/header.tsx
//
// تفاوت‌ها با مرجع: `HeaderOrganizationSwitcher` حذف شد (این محصول tenant را از session
// می‌گیرد و دموی فعلی یک `Carrier` دارد — ت۱)، و `NotificationBell` حذف شد (مدل اعلان
// در این اپ نیست — ت۸).
'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { HeaderBreadcrumb } from '@atlas/ui'
import { useScrollPosition } from '../hooks/use-scroll-position'
import { useMenu } from '../hooks/use-menu'
import { sidebarMenu, MenuItem } from '@/config/menu'
import { Container } from '@atlas/ui'
import { LANGUAGE_SWITCHING_ENABLED } from '@/i18n/config'
import { LanguageSwitcher } from './language-switcher'
import { HeaderUserMenu } from './header-user-menu'

const SYSTEM_NAME = 'بارنامه'

export function Header() {
  const pathname = usePathname()
  const scrollPosition = useScrollPosition()
  const headerSticky = scrollPosition > 0
  const { getBreadcrumb } = useMenu(pathname)

  const breadcrumbItems = useMemo(
    () => [{ title: SYSTEM_NAME }, ...getBreadcrumb(sidebarMenu)] as MenuItem[],
    [getBreadcrumb]
  )

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border'
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        <div className="flex lg:hidden items-center gap-2.5 order-first">
          {/* نشان کوچک موبایل — etebar این‌جا تصویر /media/app/tavonigas.png دارد؛
              دارایی برند این کارفرما هنوز در public نیست (همان TODO ی sidebar.tsx). */}
          <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
              ب
            </span>
            <span className="text-sm font-semibold text-mono">{SYSTEM_NAME}</span>
          </Link>
        </div>

        <div className="hidden lg:flex items-center order-first">
          <HeaderBreadcrumb items={breadcrumbItems} />
        </div>

        <div className="flex items-center gap-3 ms-auto">
          {/* کلید زبان فقط وقتی i18n/config روشنش کرده باشد (کارت ۱: خاموش) */}
          {LANGUAGE_SWITCHING_ENABLED && <LanguageSwitcher />}
          <HeaderUserMenu />
        </div>
      </Container>
    </header>
  )
}
