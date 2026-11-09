// Source: apps/etebar/components/layouts/sidebar/sidebar-menu.tsx
//
// تفاوت با مرجع: کلید «سامانه اعتبار» (`creditModule` / `useCreditModuleEnabled` /
// `isCreditLockedFor`) حذف شد؛ فقط `disabled` ی خودِ آیتم می‌ماند. فیلتر نقش روی
// `Role` ی این اپ تایپ شده است، نه `string`.
'use client'

import { JSX, useCallback } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { sidebarMenu, MenuItem } from '@/config/menu'
import { useCurrentUser } from '../hooks/use-current-user'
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
  const searchParams = useSearchParams()
  const { user } = useCurrentUser()
  const role = user?.role

  // card 19: an item with a `?query` portion is active only when both pathname and all its
  // query params match the current URL. A plain item (no `?`) must NOT be highlighted when a
  // more-specific sibling (same path + query) is active.
  const matchPath = useCallback(
    (path: string): boolean => {
      const qIdx = path.indexOf('?')
      if (qIdx !== -1) {
        // Item has query params — require exact pathname + all those params present in current URL
        const itemPathname = path.slice(0, qIdx)
        const itemParams = new URLSearchParams(path.slice(qIdx + 1))
        if (itemPathname !== pathname) return false
        for (const [key, value] of itemParams.entries()) {
          if (searchParams.get(key) !== value) return false
        }
        return true
      }
      // Plain item — only match if no sibling with the same pathname + extra query params is active
      // (i.e. do not highlight /dashboard/waybills when ?status=SHORTAGE is active)
      if (path === pathname) {
        // Active only if the current URL has no query params that belong to a more-specific sibling
        return searchParams.toString() === ''
      }
      return path.length > 1 && pathname.startsWith(path) && searchParams.toString() === ''
    },
    [pathname, searchParams]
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

  const filterByRole = (items: MenuItem[]): MenuItem[] => {
    return items.filter((item) => {
      if (!item.roles || item.roles.length === 0) return true
      // تا وقتی session نیامده (status === 'loading') نقش نداریم ⇒ آیتمِ نقش‌دار پنهان
      // می‌ماند، نه این‌که به همه نشان داده شود.
      return !!role && item.roles.includes(role)
    })
  }

  const buildMenu = (items: MenuItem[]): JSX.Element[] => {
    return filterByRole(items).map((item, index) => {
      if (item.heading) return buildHeading(item, index)
      if (item.disabled) return buildItemDisabled(item, index)
      return buildItem(item, index)
    })
  }

  const buildHeading = (item: MenuItem, index: number): JSX.Element => (
    <AccordionMenuLabel key={index}>{item.heading}</AccordionMenuLabel>
  )

  // Source: vendor/metronic/.../app/components/layouts/demo1/components/sidebar-menu.tsx (buildMenuItemRootDisabled)
  const buildItemDisabled = (item: MenuItem, index: number): JSX.Element => (
    <AccordionMenuItem
      key={index}
      value={`disabled-${index}`}
      className="text-sm font-medium"
    >
      {item.icon && <KeenIcon icon={item.icon} className="text-base shrink-0" />}
      <span data-slot="accordion-menu-title">{item.title}</span>
      <Badge variant="secondary" size="sm" className="ms-auto me-[-10px]">
        به زودی
      </Badge>
    </AccordionMenuItem>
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
          {item.badge && (
            <Badge
              variant={item.badgeVariant === 'danger' ? 'destructive' : 'secondary'}
              className="ms-auto text-[10px] px-1 py-0"
            >
              {item.badge}
            </Badge>
          )}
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
        {buildMenu(sidebarMenu)}
      </AccordionMenu>
    </div>
  )
}
