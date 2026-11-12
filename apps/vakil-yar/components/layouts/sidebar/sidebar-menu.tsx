// Source: apps/etebar/components/layouts/sidebar/sidebar-menu.tsx
// تفاوت عمدی (VKL-M11، خواست سعید ۱۴۰۵/۰۸/۲۱ «منو کوچک است»): آیکون text-lg (۱۸px) مثل Metronic HTML demo1
// (dist/html/demo1 kt-menu-icon text-lg)؛ عنوان ۱۵px و زیرمنو ۱۴px به‌جای ۱۴/۱۳ تا Vazirmatn هم‌اندازه‌ی دیداری Inter شود.
'use client'

import { JSX, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { sidebarMenu, MenuItem, canSeeMenuItem } from '@/config/menu'
import type { ModuleMenuItem } from '@/lib/modules/types'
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
import { KeenIcon, ComingSoonBadge, comingSoonToast } from '@atlas/ui'

export function SidebarMenu() {
  const pathname = usePathname()
  const { user } = useCurrentUser()

  // منو از core (config/menu.ts) + registry ماژول‌ها ساخته می‌شود — نه یک آرایه‌ی
  // ثابت مرکزی. افزودن ماژول جدید فقط lib/modules/registry.ts را تغییر می‌دهد.
  // آیتم‌های ماژول‌ها با فیلد `section` زیر همان بخش هسته می‌نشینند؛ آنچه بخش ندارد
  // یا بخشش وجود ندارد، انتهای منو می‌آید. هیچ ماژولی config/menu.ts را ویرایش نمی‌کند.
  const menuItems = useMemo<MenuItem[]>(() => {
    const moduleItems = getModuleMenuItems()
    const toMenuItem = (m: ModuleMenuItem): MenuItem => ({
      title: m.title,
      path: m.path,
      icon: m.icon,
      roles: m.roles,
      permissions: m.permissions,
      comingSoon: m.comingSoon,
      expectedSprint: m.expectedSprint,
    })

    const result: MenuItem[] = []
    const used = new Set<ModuleMenuItem>()

    for (const item of sidebarMenu) {
      result.push(item)
      // آیتم‌های ماژول بلافاصله بعد از عنوان بخش می‌آیند، نه ته بخش — تا فیچرهای
      // اصلی (پرونده‌ها، رزومه) بالای آیتم‌های «به‌زودی» همان بخش بنشینند.
      if (item.heading) {
        for (const m of moduleItems) {
          if (m.section === item.heading && !used.has(m)) {
            used.add(m)
            result.push(toMenuItem(m))
          }
        }
      }
    }

    const orphans = moduleItems.filter((m) => !used.has(m))
    if (orphans.length) result.push(...orphans.map(toMenuItem))

    return result
  }, [])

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

  // منطق دیدپذیری در config/menu.ts است، نه این‌جا — نوار پایین موبایل هم همان را
  // می‌خواند. رجوع به کامنت `canSeeMenuItem` برای اینکه چرا همگام است.
  const canSeeItem = (item: MenuItem): boolean => canSeeMenuItem(item, user)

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
          <AccordionMenuSubTrigger className="text-[15px] font-medium flex items-center gap-2">
            {item.icon && (
              <KeenIcon icon={item.icon} className="text-lg shrink-0" />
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
                  className="text-sm"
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

    // آیتم «به‌زودی»: صفحه‌اش هست و باز می‌شود (کارفرما باید ساختار را ببیند)، ولی
    // نشان یکدست S1-S را می‌گیرد تا با فیچر فعال اشتباه نشود.
    return (
      <AccordionMenuItem
        key={index}
        value={item.path || ''}
        className={cn('text-[15px] font-medium', item.disabled && 'opacity-50')}
      >
        <Link
          href={item.disabled ? '#' : item.path || '#'}
          onClick={(e) => {
            if (item.disabled) {
              e.preventDefault()
              comingSoonToast(item.title, item.expectedSprint)
            }
          }}
          className="flex items-center grow gap-2"
        >
          {item.icon && (
            <KeenIcon icon={item.icon} className="text-lg shrink-0" />
          )}
          <span data-slot="accordion-menu-title" className="grow">{item.title}</span>
          {item.comingSoon && <ComingSoonBadge expectedSprint={item.expectedSprint} className="ms-auto" />}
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
