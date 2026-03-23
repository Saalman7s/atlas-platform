'use client'

import { Fragment } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { sidebarMenu, MenuItem } from '@/config/menu'
import { cn } from '@/lib/utils'

function findBreadcrumb(
  items: MenuItem[],
  pathname: string,
  trail: MenuItem[] = []
): MenuItem[] | null {
  for (const item of items) {
    if (item.path === pathname) return [...trail, item]
    if (item.children) {
      const found = findBreadcrumb(item.children, pathname, [...trail, item])
      if (found) return found
    }
  }
  return null
}

export function HeaderBreadcrumb() {
  const pathname = usePathname()
  const items = findBreadcrumb(sidebarMenu, pathname) ?? []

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
