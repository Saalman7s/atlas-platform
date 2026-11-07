// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/components/sidebar.tsx
//       + .../demo4/components/sidebar-secondary.tsx (9.3.4 — 9.5.0 ships no demo4 components/)
//
// SMO-M36/B — Layout 4. Replaces SMO-M27's ClickUp-style two-column graft
// (which kept demo1's `.sidebar` hook class and a `dark` skin): this is
// upstream's sidebar as-is, an icon column + a secondary column on `bg-muted`.
//
// Deliberate differences from upstream:
//  1) The secondary column holds the smart managers (`SidebarChats`) on every
//     route, not a per-section menu — Saeed's 08/14 decision (sessions are the
//     centre of the app). Upstream also switches the secondary column by route
//     (`pathname === '/' ? Dashboard : Default`); the section links upstream
//     shows there live in the icon column here (`icon-nav.tsx`).
//  2) Collapse (kept from before): the secondary column is not rendered and
//     the layout narrows `--sidebar-width` to the icon column's 70px.
//  3) The secondary column is a flex column (`min-h-0 grow`) instead of a
//     `max-h-[calc(100vh-2rem)]` box, so its list scrolls inside a header that
//     stays put (the «+ new session» button never scrolls away).
//  4) SMO-M36/D1: the expanded sidebar is resizable from its end edge
//     (`SidebarResizeHandle`, min/max, `localStorage`) — upstream is fixed at
//     290px. `relative` is not needed: the root is already `fixed`.
'use client'

import { useSidebar } from '@/hooks/use-sidebar'
import { IconNav } from './icon-nav'
import { SidebarChats } from './sidebar-chats'
import { SidebarResizeHandle } from './sidebar-resize-handle'

export function Sidebar() {
  const { isCollapsed } = useSidebar()

  return (
    <div className="fixed top-0 bottom-0 z-20 flex items-stretch shrink-0 w-(--sidebar-width) bg-muted">
      <IconNav />
      {!isCollapsed && <SidebarSecondary />}
      {!isCollapsed && <SidebarResizeHandle />}
    </div>
  )
}

/** Upstream `SidebarSecondary` — also used by the mobile drawer in `header.tsx`. */
export function SidebarSecondary() {
  return (
    <div className="flex min-h-0 min-w-0 grow flex-col ps-3.5 pe-1 my-5">
      <SidebarChats forceShow />
    </div>
  )
}
