// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-38/components/toolbar.tsx
// (Metronic 9.5.0 — SMO-M36/A). The AI Chat page
// (metronic-tailwind-react-concepts/app/ai/chat/page.tsx) imports its toolbar
// from `@/components/layouts/ai/components/toolbar`, but the 9.5.0 concepts
// package ships `components/layouts/ai/index.tsx` WITHOUT its `components/`
// folder (same kind of gap as the demo1..10 one in VENDOR_NOTES.md). Layout 38
// is the AI-chatbot starter layout and carries the same three components, so
// they are copied from there.
//
// Not `Toolbar` from `@atlas/ui`: that one is demo1's page toolbar
// (`pb-5`, no wrap, no vertical padding) — a different component, not a
// stale copy of this one. Only differences from upstream: the names carry a
// `Chat` prefix so they cannot be confused with the `@atlas/ui` ones, and the
// row takes a `className` (session-chat adds the thread's horizontal padding,
// which upstream gets from `container-fluid`), and the heading has `min-w-0`
// so a long session name truncates instead of pushing the actions off-row.
//
// SMO-M36/B — two deliberate changes, both for "the most height for the chat":
//  1) vertical padding `py-2.5` (upstream `py-3 lg:py-5`): with Layout 4 the
//     toolbar is the only chrome above the thread on desktop.
//  2) an *actions slot*. The session's action bar (`session-actions.tsx`) used
//     to be its own bordered row under this toolbar. It is a sibling of the
//     toolbar in `session-chat.tsx`, not a child, so it cannot reach the
//     toolbar through context; instead `ChatToolbarActions` publishes a DOM
//     node here and `SessionActions` portals its buttons into it (React
//     portals keep context and event bubbling, so nothing about the dialogs
//     changes). On mobile, where this toolbar is not rendered, the Layout 4
//     header publishes the same slot (`ChatToolbarSlot`), so the compact
//     action bar sits in the header row instead of a row of its own.
//     No slot mounted ⇒ `SessionActions` renders inline exactly as before.
'use client'

import { useLayoutEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/* ── actions slot store ──────────────────────────────────────────────────
   A stack, not a single value: during a resize across the mobile breakpoint
   the new slot can mount before the old one unmounts, and a single value
   would then be cleared by the old slot's cleanup. The last mounted wins. */
const slotStack: HTMLElement[] = []
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function currentSlot(): HTMLElement | null {
  return slotStack[slotStack.length - 1] ?? null
}

/** Stable ref callback (React 19 ref cleanup) — registers a slot node. */
function slotRef(node: HTMLElement | null) {
  if (!node) return
  slotStack.push(node)
  emit()
  return () => {
    const index = slotStack.lastIndexOf(node)
    if (index !== -1) slotStack.splice(index, 1)
    emit()
  }
}

/**
 * The DOM node the session action bar should portal into, or `null`.
 *
 * A layout effect, not `useSyncExternalStore`: the store subscription of the
 * latter is a passive effect, so the bar would paint one frame inline before
 * moving into the slot. Slots are earlier in the tree than the bar (the
 * toolbar precedes it in `session-chat.tsx`, the header precedes <main>), so
 * their ref callbacks have already run when this layout effect does, and the
 * re-render it triggers happens before the browser paints.
 */
export function useChatToolbarSlot(): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const sync = () => setSlot(currentSlot())
    sync()
    return subscribe(sync)
  }, [])
  return slot
}

/** A bare slot for hosts other than `ChatToolbarActions` (the mobile header). */
export function ChatToolbarSlot({ className }: { className?: string }) {
  return <div ref={slotRef} data-slot="chat-toolbar-slot" className={cn('flex items-center gap-1', className)} />
}

export function ChatToolbar({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3.5 py-2.5', className)}>
      {children}
    </div>
  )
}

export function ChatToolbarActions({ children }: { children?: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      {children}
      <div ref={slotRef} data-slot="chat-toolbar-slot" className="flex flex-wrap items-center gap-2" />
    </div>
  )
}

export function ChatToolbarHeading({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col justify-center gap-2">{children}</div>
}
