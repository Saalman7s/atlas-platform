import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  description,
  backHref,
  actions,
  className,
}: {
  title: string
  description?: React.ReactNode
  backHref?: string
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-2xl border border-border/60 bg-gradient-to-l from-primary/5 via-background to-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
      dir="rtl"
    >
      <div className="min-w-0 space-y-1">
        {backHref ? (
          <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ChevronRight className="h-4 w-4" />
            بازگشت
          </Link>
        ) : null}
        <h1 className="text-xl font-black text-foreground md:text-2xl">{title}</h1>
        {description ? <div className="text-sm text-muted-foreground">{description}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
