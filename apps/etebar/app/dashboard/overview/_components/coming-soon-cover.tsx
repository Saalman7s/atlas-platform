import type { ReactNode } from 'react'
import { Hourglass } from 'lucide-react'
import { Badge } from '@atlas/ui'

interface IComingSoonCoverProps {
  /** وقتی false است children بی‌پوشش رندر می‌شود (مثلاً SUPER_ADMIN یا کلید اعتبار روشن) */
  active?: boolean
  title: string
  description?: string
  className?: string
  children: ReactNode
}

/** کاور شیشه‌ای «به‌زودی» روی یک بخش — الگوی قفل credit-module-toggle؛ محتوای زیر تعاملی نیست. */
export function ComingSoonCover({ active = true, title, description, className, children }: IComingSoonCoverProps) {
  if (!active) return <>{children}</>
  return (
    <div className={`relative h-full ${className ?? ''}`}>
      <div className="h-full pointer-events-none select-none opacity-60" aria-hidden="true" inert>
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/70 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-2 text-center px-6">
          <Hourglass className="size-6 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">{title}</p>
          <Badge variant="warning" appearance="light" size="sm">
            به‌زودی
          </Badge>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      </div>
    </div>
  )
}
