'use client'

import { Fragment, useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { sidebarMenu, MenuItem } from '@/config/menu'
import { useMenu } from '@/hooks/use-menu'
import { cn } from '@/lib/utils'

/** نام کوتاه سامانه — همون رشته‌ای که در متادیتای <title> صفحات استفاده می‌شود (layout.tsx) */
const SYSTEM_NAME = 'اعتبار'

/**
 * زیرصفحاتی که در sidebarMenu نیستن (چون سرشون یک لینک مستقیمه، نه آکاردئون) ولی باید
 * یک سگمنت آخر به breadcrumb اضافه کنن — کلید، pathname دقیق صفحه است.
 */
const EXTRA_BREADCRUMB_SEGMENTS: Record<string, string> = {
  '/dashboard/my-shares/transactions': 'تراکنش‌ها',
}

export function HeaderBreadcrumb() {
  const pathname = usePathname()
  const { getBreadcrumb } = useMenu(pathname)
  const items = useMemo(() => {
    const base: MenuItem[] = [{ title: SYSTEM_NAME }, ...getBreadcrumb(sidebarMenu)]
    const extra = EXTRA_BREADCRUMB_SEGMENTS[pathname]
    return extra ? [...base, { title: extra }] : base
  }, [getBreadcrumb, pathname])

  if (items.length === 0) return null

  return (
    <div className="flex items-center gap-1.25 text-xs lg:text-sm font-medium mb-2.5 lg:mb-0">
      {items.map((item, index) => {
        const last = index === items.length - 1
        return (
          <Fragment key={index}>
            <span className={cn(last ? 'text-mono' : 'text-secondary-foreground')}>
              {item.title}
            </span>
            {!last && (
              <ChevronLeft className="size-3.5 text-muted-foreground" />
            )}
          </Fragment>
        )
      })}
    </div>
  )
}
