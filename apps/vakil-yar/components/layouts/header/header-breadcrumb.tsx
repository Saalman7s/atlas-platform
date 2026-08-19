// Source: apps/etebar/components/layouts/header/header-breadcrumb.tsx
'use client'

import { Fragment, useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { sidebarMenu, MenuItem } from '@/config/menu'
import { getModuleMenuItems } from '@/lib/modules/registry'
import { useMenu } from '@/hooks/use-menu'
import { cn } from '@/lib/utils'

export function HeaderBreadcrumb() {
  const pathname = usePathname()
  const { getBreadcrumb } = useMenu(pathname)
  const menuItems = useMemo<MenuItem[]>(() => [...sidebarMenu, ...getModuleMenuItems()], [])
  const items = useMemo(() => getBreadcrumb(menuItems), [getBreadcrumb, menuItems])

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
              <ChevronRight className="size-3.5 text-muted-foreground" />
            )}
          </Fragment>
        )
      })}
    </div>
  )
}
