'use client'

import { Fragment } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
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
    <div className="flex items-center gap-1.25 text-xs lg:text-sm font-medium">
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        return (
          <Fragment key={index}>
            {item.path && !isLast ? (
              <Link
                href={item.path}
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                {item.title}
              </Link>
            ) : (
              <span className={cn(isLast ? 'text-foreground font-semibold' : 'text-muted-foreground')}>
                {item.title}
              </span>
            )}
            {!isLast && (
              <ChevronLeft className="size-3.5 text-muted-foreground rtl:rotate-180" />
            )}
          </Fragment>
        )
      })}
    </div>
  )
}
