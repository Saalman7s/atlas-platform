// Source: apps/etebar/components/layouts/sidebar/sidebar-menu.tsx
'use client'

import { JSX, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { sidebarMenu, MenuItem } from '@/config/menu'
import { getModuleMenuItems } from '@/lib/modules/registry'
import { useCurrentUser } from '@/hooks/use-current-user'
import { cn } from '@/lib/utils'
import {
  AccordionMenu,
  AccordionMenuClassNames,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuLabel,
  AccordionMenuSub,
  AccordionMenuSubContent,
  AccordionMenuSubTrigger,
} from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

export function SidebarMenu() {
  const pathname = usePathname()
  const { user } = useCurrentUser()

  // منو از core (config/menu.ts) + registry ماژول‌ها ساخته می‌شود — نه یک آرایه‌ی
  // ثابت مرکزی. افزودن ماژول جدید فقط lib/modules/registry.ts را تغییر می‌دهد.
  const menuItems = useMemo<MenuItem[]>(
    () => [...sidebarMenu, ...getModuleMenuItems()],
    []
  )

  const matchPath = useCallback(
    (path: string): boolean =>
      path === pathname || (path.length > 1 && pathname.startsWith(path)),
    [pathname]
  )

  const classNames: AccordionMenuClassNames = {
    root: 'lg:ps-1 space-y-3',
    group: 'gap-px',
    label: 'uppercase text-xs font-medium text-muted-foreground/70 pt-2.25 pb-px',
    separator: '',
    item: 'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    sub: '',
    subTrigger: 'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    subContent: 'py-0',
    indicator: '',
  }

  const canSeeItem = (item: MenuItem): boolean => {
    const hasRoleGate = !!item.roles?.length
    if (!hasRoleGate) return true
    // TODO: در S1-C جایگزین با can(user, capability) از lib/auth/capabilities.ts می‌شود
    return item.roles!.includes(user?.roleKey ?? '')
  }

  const filterByRole = (items: MenuItem[]): MenuItem[] => items.filter(canSeeItem)

  const buildMenu = (items: MenuItem[]): JSX.Element[] => {
    return filterByRole(items).map((item, index) => {
      if (item.heading) return buildHeading(item, index)
      return buildItem(item, index)
    })
  }

  const buildHeading = (item: MenuItem, index: number): JSX.Element => (
    <AccordionMenuLabel key={index}>{item.heading}</AccordionMenuLabel>
  )

  const buildItem = (item: MenuItem, index: number): JSX.Element => {
    if (item.children) {
      return (
        <AccordionMenuSub key={index} value={item.path || `root-${index}`}>
          <AccordionMenuSubTrigger className="text-sm font-medium flex items-center gap-2">
            {item.icon && (
              <KeenIcon icon={item.icon} className="text-base shrink-0" />
            )}
            <span data-slot="accordion-menu-title">{item.title}</span>
          </AccordionMenuSubTrigger>
          <AccordionMenuSubContent
            type="single"
            collapsible
            parentValue={item.path || `root-${index}`}
            className="ps-6"
          >
            <AccordionMenuGroup>
              {filterByRole(item.children).map((child, ci) => (
                <AccordionMenuItem
                  key={ci}
                  value={child.path || ''}
                  className="text-[13px]"
                >
                  <Link
                    href={child.path || '#'}
                    className="flex items-center grow gap-2"
                  >
                    {child.icon && (
                      <KeenIcon icon={child.icon} className="text-base shrink-0 opacity-60" />
                    )}
                    <span className="grow">{child.title}</span>
                    {child.badge && (
                      <Badge
                        variant={child.badgeVariant === 'danger' ? 'destructive' : 'secondary'}
                        className="ms-auto text-[10px] px-1 py-0"
                      >
                        {child.badge}
                      </Badge>
                    )}
                  </Link>
                </AccordionMenuItem>
              ))}
            </AccordionMenuGroup>
          </AccordionMenuSubContent>
        </AccordionMenuSub>
      )
    }

    return (
      <AccordionMenuItem
        key={index}
        value={item.path || ''}
        className="text-sm font-medium"
      >
        <Link
          href={item.path || '#'}
          className="flex items-center grow gap-2"
        >
          {item.icon && (
            <KeenIcon icon={item.icon} className="text-base shrink-0" />
          )}
          <span data-slot="accordion-menu-title" className="grow">{item.title}</span>
        </Link>
      </AccordionMenuItem>
    )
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
        {buildMenu(menuItems)}
      </AccordionMenu>
    </div>
  )
}
