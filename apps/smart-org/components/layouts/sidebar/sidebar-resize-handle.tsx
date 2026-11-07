'use client'

// SMO-M36/D1 — لبه‌ی کشیدنی سایدبار. عرض کل سایدبار همان `--sidebar-width`
// است که `dashboard-layout.tsx` روی <body> با کلاس می‌گذارد (۲۹۰px / ۷۰px
// جمع‌شده)؛ این‌جا فقط یک style ی inline روی <body> آن را می‌پوشاند — inline
// بر کلاس برنده است، پس `lg:ms-(--sidebar-width)` ی قاب محتوا هم بی تغییر
// همراه می‌شود و فایل layout (بیرون از مسیر این کارت) دست نمی‌خورد.
// - فقط وقتی سایدبار دسکتاپ پهن رندر شده: unmount (موبایل) یا جمع‌شدن ⇒
//   style برداشته می‌شود و کلاس layout (۷۰px) دوباره حاکم است.
// - حین کشیدن فقط style ی <body> عوض می‌شود (بی رندر React)؛ رها کردن ⇒
//   یک بار در `localStorage`.
// - دوبار کلیک ⇒ پیش‌فرض؛ صفحه‌کلید (←/→، Home) برای دسترس‌پذیری.
// - RTL منطقی: لبه `end-0` است و جهت کشیدن از `direction` ی خود سند.
import { useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '@/lib/utils'
import {
  SIDEBAR_WIDTH_DEFAULT,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  clampSidebarWidth,
  updateSidebarPrefs,
  useSidebarPrefs,
} from './sidebar-prefs-store'

const VAR = '--sidebar-width'
/**
 * SMO-M36/G: while dragging, `sidebar.tsx` turns off the `--sidebar-width`
 * transition and lets the secondary column follow the edge 1:1.
 */
export const RESIZING_ATTR = 'data-sidebar-resizing'
const KEY_STEP = 16

function applyWidth(px: number) {
  document.body.style.setProperty(VAR, `${px}px`)
}

function isRtl(el: Element): boolean {
  return getComputedStyle(el).direction === 'rtl'
}

export function SidebarResizeHandle() {
  const { width } = useSidebarPrefs()
  const drag = useRef<{ startX: number; startWidth: number; rtl: boolean; last: number } | null>(null)

  useLayoutEffect(() => {
    applyWidth(width)
    return () => {
      document.body.style.removeProperty(VAR)
      document.body.removeAttribute(RESIZING_ATTR)
    }
  }, [width])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { startX: event.clientX, startWidth: width, rtl: isRtl(event.currentTarget), last: width }
    document.body.style.setProperty('cursor', 'col-resize')
    document.body.style.setProperty('user-select', 'none')
    document.body.setAttribute(RESIZING_ATTR, '')
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    const delta = d.rtl ? d.startX - event.clientX : event.clientX - d.startX
    const next = clampSidebarWidth(d.startWidth + delta)
    if (next === d.last) return
    d.last = next
    applyWidth(next)
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    drag.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    document.body.style.removeProperty('cursor')
    document.body.style.removeProperty('user-select')
    updateSidebarPrefs({ width: d.last })
    document.body.removeAttribute(RESIZING_ATTR)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const rtl = isRtl(event.currentTarget)
    // «بیرون» = سمت محتوا: در RTL چپ، در LTR راست.
    const grow = rtl ? 'ArrowLeft' : 'ArrowRight'
    const shrink = rtl ? 'ArrowRight' : 'ArrowLeft'
    let next: number | null = null
    if (event.key === grow) next = width + KEY_STEP
    else if (event.key === shrink) next = width - KEY_STEP
    else if (event.key === 'Home') next = SIDEBAR_WIDTH_DEFAULT
    if (next === null) return
    event.preventDefault()
    updateSidebarPrefs({ width: next })
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="تغییر عرض «مدیرهای هوشمند»"
      aria-valuemin={SIDEBAR_WIDTH_MIN}
      aria-valuemax={SIDEBAR_WIDTH_MAX}
      aria-valuenow={width}
      tabIndex={0}
      title="برای تغییر عرض بکشید — دوبار کلیک: اندازه‌ی پیش‌فرض"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={() => updateSidebarPrefs({ width: SIDEBAR_WIDTH_DEFAULT })}
      onKeyDown={onKeyDown}
      className={cn(
        'absolute inset-y-0 end-0 z-30 w-1.5 cursor-col-resize touch-none outline-none transition-colors',
        'hover:bg-primary/20 focus-visible:bg-primary/30 active:bg-primary/30',
      )}
    />
  )
}
