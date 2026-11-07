'use client'

/**
 * collapsible-system-card.tsx — generic toggleable card used by both
 * `system-tag-card.tsx` (four existing tag types) and `system-event-card.tsx`
 * (seven transcript event types).  Extracted from `system-tag-card.tsx`'s
 * local `CollapsibleCard` (SMO-M35/I) so a single component serves all
 * system/event cards without duplication.
 *
 * Tokens from Metronic 9.5.0 AI Chat (chat-message.tsx):
 *   wrapper   rounded-2xl  shadow-sm
 *   separator border-t border-border
 */

import { useState } from 'react'
import { KeenIcon } from '@atlas/ui'
import { textDir } from '../text-dir'

/** A thin toggle card wrapping a summary line + collapsible details. */
export function CollapsibleCard({
  icon,
  summary,
  badge,
  children,
  variant = 'default',
}: {
  icon: string
  summary: string
  badge?: string
  children: React.ReactNode
  variant?: 'default' | 'error' | 'warning'
}) {
  const [open, setOpen] = useState(false)

  const variantClass =
    variant === 'error'
      ? 'border-destructive/30 bg-destructive/5'
      : variant === 'warning'
        ? 'border-warning/30 bg-warning/5'
        : 'border-border bg-muted/30'

  return (
    <div className={`my-1.5 rounded-2xl border shadow-sm ${variantClass} text-sm`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-start"
        aria-expanded={open}
      >
        <KeenIcon icon={icon} className="shrink-0 text-base text-muted-foreground" />
        <span
          dir={textDir(summary)}
          className="flex-1 text-[0.8125rem] font-medium text-foreground"
        >
          {summary}
        </span>
        {badge && (
          <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground">
            {badge}
          </span>
        )}
        <KeenIcon
          icon={open ? 'up' : 'down'}
          className="shrink-0 text-xs text-muted-foreground"
        />
      </button>
      {open && (
        <div className="border-t border-border px-3 py-2">
          {children}
        </div>
      )}
    </div>
  )
}
