'use client'

import { Fragment } from 'react'
import { ChevronLeft } from 'lucide-react'
import { cn } from '../../lib/utils'

interface BreadcrumbItem {
  title?: string
}

interface HeaderBreadcrumbProps {
  items: BreadcrumbItem[]
}

export function HeaderBreadcrumb({ items }: HeaderBreadcrumbProps) {
  const visibleItems = items.filter((item) => !!item.title)
  if (visibleItems.length === 0) return null

  return (
    <div className="flex items-center gap-1.25 text-xs lg:text-sm font-medium mb-2.5 lg:mb-0">
      {visibleItems.map((item, index) => {
        const last = index === visibleItems.length - 1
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
