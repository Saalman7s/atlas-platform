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
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function ChatToolbar({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3.5 py-3 lg:py-5', className)}>
      {children}
    </div>
  )
}

export function ChatToolbarActions({ children }: { children?: ReactNode }) {
  return <div className="flex items-center gap-2.5">{children}</div>
}

export function ChatToolbarHeading({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col justify-center gap-2">{children}</div>
}
