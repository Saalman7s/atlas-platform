// Source: apps/etebar/components/layouts/header/header.tsx (بخش breadcrumbItems)
// مسیر جاری را از همان منویی می‌سازد که سایدبار می‌خواند، تا دو منبع حقیقت نباشد.
'use client'

import { useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { HeaderBreadcrumb as CoreHeaderBreadcrumb } from '@atlas/ui'
import { MENU_SIDEBAR } from '@/config/menu.config'
import { MENU_PORTAL_SIDEBAR } from '@/config/portal-menu.config'
import type { MenuConfig } from '@/config/types'
import { branding } from '@/config/branding'

/** صفحاتی که خودشان آیتم منو ندارند و باید یک پله‌ی اضافه در breadcrumb بگیرند */
const EXTRA_BREADCRUMB_SEGMENTS: Record<string, string> = {
  '/dashboard/personnel/new': 'پرسنل جدید',
  '/dashboard/contracts/new': 'پیمان جدید',
  '/dashboard/personnel/bulk-import': 'ورود گروهی پرسنل',
  '/dashboard/personnel/bulk-import/history': 'تاریخچه‌ی ورود گروهی',
  '/dashboard/monthly-payroll/bulk-import': 'بارگذاری گروهی فیش',
}

interface Crumb {
  title?: string
}

/** آیا `pathname` زیرمجموعه‌ی `path` است؟ مرزِ سِگمنت رعایت می‌شود تا
 *  `/dashboard/personnel-x` با `/dashboard/personnel` جور در نیاید. */
function covers(path: string, pathname: string): boolean {
  return pathname === path || pathname.startsWith(path.replace(/\/$/, '') + '/')
}

/**
 * عمیق‌ترین آیتمِ منطبق را برمی‌گرداند، نه اولین را.
 *
 * `useMenu().getBreadcrumb` اولین آیتمی را برمی‌گرداند که `pathname.startsWith`ِ
 * مسیرش باشد؛ چون «خانه» با مسیر `/dashboard` سرِ فهرست است و پیشوندِ *همه‌ی*
 * صفحات داشبورد هم هست، در هر صفحه‌ای فقط «خانه» نمایش داده می‌شد. این‌جا
 * بلندترین مسیرِ منطبق برنده می‌شود و فقط اجدادِ خودش در مسیر می‌آیند.
 */
function resolveBreadcrumb(items: MenuConfig, pathname: string): Crumb[] {
  let best: Crumb[] = []
  let bestLength = -1

  const walk = (nodes: MenuConfig, trail: Crumb[]): void => {
    for (const item of nodes) {
      const next = item.title ? [...trail, { title: item.title }] : trail
      if (item.path && covers(item.path, pathname) && item.path.length > bestLength) {
        bestLength = item.path.length
        best = next
      }
      if (item.children) walk(item.children, next)
    }
  }

  walk(items, [])
  return best
}

export function HeaderBreadcrumb() {
  const pathname = usePathname()
  const isPortal = pathname.startsWith('/portal')

  const items = useMemo(() => {
    const menu = isPortal ? MENU_PORTAL_SIDEBAR : MENU_SIDEBAR
    const base: Crumb[] = [
      { title: branding.tagline },
      ...resolveBreadcrumb(menu, pathname),
    ]
    const extra = EXTRA_BREADCRUMB_SEGMENTS[pathname]
    return extra ? [...base, { title: extra }] : base
  }, [isPortal, pathname])

  return <CoreHeaderBreadcrumb items={items} />
}
