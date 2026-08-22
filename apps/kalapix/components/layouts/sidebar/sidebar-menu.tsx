// Source: apps/mizban/components/layouts/sidebar/sidebar-menu.tsx (simplified — no role/module gating)
'use client'

import { useCallback } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { sidebarMenu } from '@/config/menu'
import {
  AccordionMenu,
  AccordionMenuClassNames,
  AccordionMenuGroup,
  AccordionMenuItem,
} from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

export function SidebarMenu() {
  const pathname = usePathname()

  const matchPath = useCallback(
    (path: string): boolean =>
      path === pathname || (path.length > 1 && pathname.startsWith(path)),
    [pathname],
  )

  const classNames: AccordionMenuClassNames = {
    root: 'lg:ps-1 space-y-3',
    group: 'gap-px',
    label: 'uppercase text-xs font-medium text-muted-foreground/70 pt-2.25 pb-px',
    separator: '',
    item: 'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    sub: '',
    subTrigger: '',
    subContent: '',
    indicator: '',
  }

  return (
    <div className="kt-scrollable-y-hover flex grow shrink-0 py-5 px-5 lg:max-h-[calc(100vh-5.5rem)]">
      <AccordionMenu
        selectedValue={pathname}
        matchPath={matchPath}
        type="single"
        collapsible
        classNames={classNames}
      >
        <AccordionMenuGroup>
          {sidebarMenu.map((item, index) => (
            <AccordionMenuItem key={index} value={item.path} className="text-sm font-medium">
              <Link href={item.path} className="flex items-center grow gap-2">
                <KeenIcon icon={item.icon} className="text-base shrink-0" />
                <span data-slot="accordion-menu-title" className="grow">
                  {item.title}
                </span>
              </Link>
            </AccordionMenuItem>
          ))}
        </AccordionMenuGroup>
      </AccordionMenu>
    </div>
  )
}
