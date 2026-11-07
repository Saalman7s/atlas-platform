'use client'

// SMO-M36/D1 — تنها نشانه‌ی حالت هر ردیف، پیش از نام. «در حال کار» همان
// markup ی تسک in_progress در `app/dashboard/chat/components/task-list-card.tsx`
// است (کپی، نه import: `statusIcon` آن‌جا export نیست و آن مسیر مال D2 است).
import { KeenIcon } from '@atlas/ui'
import type { SessionStatusIcon } from './session-status'

export function SessionStatusIconView({ icon, label }: { icon: SessionStatusIcon; label: string }) {
  const box = 'relative flex size-4 shrink-0 items-center justify-center'
  switch (icon) {
    case 'working':
      return (
        <span className={box} role="img" aria-label={label}>
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/40 motion-reduce:animate-none" />
          <span className="relative size-2.5 rounded-full border-2 border-primary" />
        </span>
      )
    case 'question':
      return (
        <span className={box} role="img" aria-label={label}>
          <KeenIcon icon="question-2" className="text-base text-warning" />
        </span>
      )
    case 'done':
      return (
        <span className={box} role="img" aria-label={label}>
          <KeenIcon icon="check-circle" className="text-base text-muted-foreground" />
        </span>
      )
    case 'failed':
      return (
        <span className={box} role="img" aria-label={label}>
          <KeenIcon icon="cross-circle" className="text-base text-destructive" />
        </span>
      )
    case 'idle':
    default:
      return (
        <span className={box} role="img" aria-label={label}>
          <span className="size-3 rounded-full border-2 border-muted-foreground/40" />
        </span>
      )
  }
}
