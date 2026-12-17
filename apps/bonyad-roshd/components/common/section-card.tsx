import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@atlas/ui'
import { cn } from '@/lib/utils'

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: {
  title?: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
}) {
  return (
    <Card className={cn('border-border/60 shadow-sm transition-shadow hover:shadow-md', className)}>
      {title || description || action ? (
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div className="min-w-0 space-y-1">
            {title ? <CardTitle className="text-base font-bold">{title}</CardTitle> : null}
            {description ? <CardDescription>{description}</CardDescription> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </CardHeader>
      ) : null}
      <CardContent className={cn('p-4 md:p-6', contentClassName)}>{children}</CardContent>
    </Card>
  )
}
