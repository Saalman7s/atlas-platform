// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/components/sidebar.tsx
//       + .../demo4/components/sidebar-secondary.tsx (9.3.4 — 9.5.0 ships no demo4 components/)
//
// SMO-M36/B — Layout 4. Replaces SMO-M27's ClickUp-style two-column graft
// (which kept demo1's `.sidebar` hook class and a `dark` skin): this is
// upstream's sidebar as-is, an icon column + a secondary column on `bg-muted`.
//
// Deliberate differences from upstream:
//  1) fixes-0821 کارت ۲ (۱۴۰۵/۰۸/۲۱): سعید تصمیم ۰۸/۱۴ را برگرداند — ستون
//     دوم دیگر «همه‌جا مدیرها» نیست؛ بر اساس route عوض می‌شود:
//     `/dashboard/chat` ⇒ همان `SidebarChats` (مدیرهای هوشمند)؛
//     سایر بخش‌ها ⇒ `SidebarSectionMenu` که زیرمجموعه‌های آن بخش را از
//     `config/menu.ts` می‌خواند (الگوی upstream `sidebar-secondary.tsx`).
//     polling ی `SidebarChats` فقط وقتی روت `/dashboard/chat` باشد اجرا می‌شود.
//  9) fixes-0821 کارت ۹ (۱۴۰۵/۰۸/۲۱): برچسب «به‌زودی» روی آیتم‌های disabled
//     با الگوی upstream تطبیق داده شد. مرجع:
//     vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/
//     demo4/components/sidebar-menu-default.tsx خطوط ۱۱۰–۱۱۳ و ۲۰۱–۲۰۴:
//       <Badge variant="secondary" size="sm" className="ms-auto me-[-10px]">
//         Soon
//       </Badge>
//     فقط متن «Soon» به «به‌زودی» تغییر کرده؛ variant، size و className عیناً upstream.
//  2) Collapse (kept from before): the secondary column is not rendered and
//     the layout narrows `--sidebar-width` to the icon column's 70px.
//  3) The secondary column is a flex column (`min-h-0 grow`) instead of a
//     `max-h-[calc(100vh-2rem)]` box, so its list scrolls inside a header that
//     stays put (the «+ new session» button never scrolls away).
//  4) SMO-M36/D1: the expanded sidebar is resizable from its end edge
//     (`SidebarResizeHandle`, min/max, `localStorage`) — upstream is fixed at
//     290px. `relative` is not needed: the root is already `fixed`.
//  5) SMO-M36/G: collapse/expand animates (~200ms). Upstream has no collapse,
//     so nothing to follow. `--sidebar-width` is registered as a `<length>`
//     (`@property`) and transitioned on <body>, so the sidebar's width AND the
//     content frame's `lg:ms-(--sidebar-width)` (in `dashboard-layout.tsx`,
//     untouched) move together in the same frame. The secondary column sits in
//     a frame of its final width clipped by `overflow-hidden`, so its list is
//     never re-laid-out mid-animation, and stays mounted for the length of the
//     collapse before it unmounts (its polling stops as before). Off while
//     dragging the edge, before the first paint (no animation on load), and
//     under `prefers-reduced-motion`.
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Badge,
  KeenIcon,
} from '@atlas/ui'
import { sidebarMenu, type MenuItem } from '@/config/menu'
import { useSidebar } from '@/hooks/use-sidebar'
import { useCurrentUser } from '@/hooks/use-current-user'
import { cn } from '@/lib/utils'
import { IconNav } from './icon-nav'
import { SidebarChats } from './sidebar-chats'
import { useSidebarPrefs } from './sidebar-prefs-store'
import { RESIZING_ATTR, SidebarResizeHandle } from './sidebar-resize-handle'

/** Icon column width (`icon-nav.tsx` `w-[70px]`). */
const ICON_COLUMN_PX = 70
const TRANSITION_MS = 200
const ANIMATE_ATTR = 'data-sidebar-animate'

const SIDEBAR_MOTION_CSS = `
@property --sidebar-width { syntax: '<length>'; inherits: true; initial-value: 290px; }
@media (prefers-reduced-motion: no-preference) {
  body[${ANIMATE_ATTR}]:not([${RESIZING_ATTR}]) { transition: --sidebar-width ${TRANSITION_MS}ms ease-out; }
}
body[${RESIZING_ATTR}] [data-slot="sidebar-secondary-frame"] { width: auto !important; flex-grow: 1; }
`

export function Sidebar() {
  const { isCollapsed } = useSidebar()
  const { width } = useSidebarPrefs()

  // Keep the secondary column for the length of the collapse animation.
  // Derived-state-from-props pattern (setState during render, guarded).
  const [prevCollapsed, setPrevCollapsed] = useState(isCollapsed)
  const [lingering, setLingering] = useState(false)
  if (prevCollapsed !== isCollapsed) {
    setPrevCollapsed(isCollapsed)
    setLingering(isCollapsed)
  }
  useEffect(() => {
    if (!lingering) return
    const id = setTimeout(() => setLingering(false), TRANSITION_MS + 40)
    return () => clearTimeout(id)
  }, [lingering])

  // Arm the transition only after the layout's body class and the stored
  // width have been applied (two frames), so a page load never animates.
  useEffect(() => {
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => document.body.setAttribute(ANIMATE_ATTR, ''))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
      document.body.removeAttribute(ANIMATE_ATTR)
    }
  }, [])

  const showSecondary = !isCollapsed || lingering

  return (
    <div className="fixed top-0 bottom-0 z-20 flex items-stretch shrink-0 w-(--sidebar-width) bg-muted">
      <style>{SIDEBAR_MOTION_CSS}</style>
      <IconNav />
      {showSecondary && (
        <div className="flex min-h-0 min-w-0 grow overflow-hidden" inert={isCollapsed || undefined}>
          <div
            data-slot="sidebar-secondary-frame"
            className="flex min-h-0 shrink-0"
            style={{ width: `calc(max(var(--sidebar-width), ${width}px) - ${ICON_COLUMN_PX}px)` }}
          >
            <SidebarSecondary />
          </div>
        </div>
      )}
      {!isCollapsed && <SidebarResizeHandle />}
    </div>
  )
}

// ─── Section menu helpers ────────────────────────────────────────────────────

/** Item classes matching upstream `sidebar-menu-default.tsx` secondary column. */
const ITEM_BASE = 'flex items-center gap-2 h-8 w-full rounded-md px-2 text-sm text-accent-foreground transition-colors'
const ITEM_ACTIVE = 'bg-background text-primary font-medium'
const ITEM_HOVER = 'hover:bg-background hover:text-primary'
const ITEM_DISABLED = 'opacity-50 cursor-not-allowed'

const PM_MANAGE_ROLES = ['OWNER', 'ADMIN', 'MANAGER'] as const

/** اتچ نقش: مشابه canSeeItem در sidebar-menu.tsx
 *  کارت ۱۶: `pm: true` ⇒ نقش OWNER/ADMIN/MANAGER یا pmManager=true از سشن. */
function canSeeChild(
  item: MenuItem,
  user: { isPlatformAdmin?: boolean; role?: string; pmManager?: boolean } | null | undefined,
): boolean {
  if (item.pm) {
    if (user?.isPlatformAdmin) return true
    return (PM_MANAGE_ROLES as readonly string[]).includes(user?.role ?? '') || !!user?.pmManager
  }
  if (item.roles?.length) {
    if (user?.isPlatformAdmin) return true
    return item.roles.includes(user?.role ?? '')
  }
  return true
}

/**
 * بخش فعال سایدبار را از `sidebarMenu` پیدا می‌کند.
 * آیتم‌هایی که `path` دارند و `pathname` با آن‌ها شروع می‌شود،
 * طولانی‌ترین تطابق را برمی‌گرداند (دقیق‌ترین بخش).
 */
function findActiveSection(
  pathname: string,
  menu: MenuItem[],
): MenuItem | null {
  let best: MenuItem | null = null
  let bestLen = 0
  for (const item of menu) {
    if (!item.path) continue
    if (pathname === item.path || (item.path.length > 1 && pathname.startsWith(item.path + '/'))) {
      if (item.path.length > bestLen) {
        best = item
        bestLen = item.path.length
      }
    }
    // also exact match
    if (pathname === item.path && item.path.length > bestLen) {
      best = item
      bestLen = item.path.length
    }
  }
  return best
}

/**
 * ستون ثانوی بخش‌محور — جایگزین «همه‌جا مدیرها» (تصمیم سعید ۱۴۰۵/۰۸/۲۱).
 * برای هر بخش، آیتم‌هایی که `roles` داری فیلتر می‌شوند.
 * بخش‌های بی زیرمجموعه (کاربران، چارت، جلسه‌ها): عنوان بخش + همان یک لینک نشان داده می‌شود.
 */
function SidebarSectionMenu() {
  const pathname = usePathname()
  const { user } = useCurrentUser()

  const section = findActiveSection(pathname, sidebarMenu)
  if (!section?.path) return null

  const isCurrent = (itemPath: string) =>
    pathname === itemPath || (itemPath.length > 1 && pathname.startsWith(itemPath + '/'))

  if (section.children?.length) {
    // بخش با زیرمجموعه: عنوان + فهرست فرزندان فیلترشده
    const visible = section.children.filter((c) => canSeeChild(c, user))
    return (
      <div className="space-y-0.5">
        <div className="uppercase text-xs font-medium text-muted-foreground/70 pt-2 pb-1 px-2">
          {section.title}
        </div>
        {visible.map((child, i) => {
          if (child.disabled || !child.path) {
            return (
              <div key={i} className={cn(ITEM_BASE, ITEM_DISABLED)} aria-disabled="true">
                {child.icon && <KeenIcon icon={child.icon} className="text-base shrink-0" />}
                <span className="grow">{child.title}</span>
                {child.disabled && (
                  <Badge variant="secondary" size="sm" className="ms-auto me-[-10px]">
                    {child.badge ?? 'به‌زودی'}
                  </Badge>
                )}
              </div>
            )
          }
          const active = isCurrent(child.path)
          return (
            <Link
              key={i}
              href={child.path}
              aria-current={active ? 'page' : undefined}
              className={cn(ITEM_BASE, ITEM_HOVER, active && ITEM_ACTIVE)}
            >
              {child.icon && <KeenIcon icon={child.icon} className="text-base shrink-0" />}
              <span className="grow">{child.title}</span>
            </Link>
          )
        })}
      </div>
    )
  }

  // بخش بی زیرمجموعه: عنوان + همان یک لینک
  const active = isCurrent(section.path)
  return (
    <div className="space-y-0.5">
      <div className="uppercase text-xs font-medium text-muted-foreground/70 pt-2 pb-1 px-2">
        {section.title}
      </div>
      <Link
        href={section.path}
        aria-current={active ? 'page' : undefined}
        className={cn(ITEM_BASE, ITEM_HOVER, active && ITEM_ACTIVE)}
      >
        {section.icon && <KeenIcon icon={section.icon} className="text-base shrink-0" />}
        <span className="grow">{section.title}</span>
      </Link>
    </div>
  )
}

/** Upstream `SidebarSecondary` — also used by the mobile drawer in `header.tsx`. */
export function SidebarSecondary() {
  const pathname = usePathname()

  // گفتگو: مدیرهای هوشمند (polling فقط اینجا فعال است)
  if (pathname.startsWith('/dashboard/chat')) {
    return (
      <div className="flex min-h-0 min-w-0 grow flex-col ps-3.5 pe-1 my-5">
        <SidebarChats forceShow />
      </div>
    )
  }

  // سایر بخش‌ها: منوی زیرمجموعه‌های بخش فعال
  return (
    <div className="kt-scrollable-y-hover flex min-h-0 min-w-0 grow flex-col ps-3.5 pe-1 my-5">
      <SidebarSectionMenu />
    </div>
  )
}
