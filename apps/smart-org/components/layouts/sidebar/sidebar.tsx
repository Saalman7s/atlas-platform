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
import { useSidebar } from '@/hooks/use-sidebar'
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

/** Upstream `SidebarSecondary` — also used by the mobile drawer in `header.tsx`. */
export function SidebarSecondary() {
  return (
    <div className="flex min-h-0 min-w-0 grow flex-col ps-3.5 pe-1 my-5">
      <SidebarChats forceShow />
    </div>
  )
}
