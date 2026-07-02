// Source: apps/etebar/components/common/empty-state.tsx
'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface EmptyStateProps {
  title: string
  description?: string
  illustration?: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
}

export function EmptyState({
  title,
  description,
  illustration = '2',
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  const hasDark = ['1','2','10','11','18','19','20'].includes(illustration)
  return (
    <Card className="p-8 lg:p-12">
      <CardContent className="p-0">
        <div className="grid justify-center py-5">
          <img
            src={`/media/illustrations/${illustration}.svg`}
            className={hasDark ? 'dark:hidden max-h-[170px]' : 'max-h-[170px]'}
            alt=""
          />
          {hasDark && (
            <img
              src={`/media/illustrations/${illustration}-dark.svg`}
              className="hidden dark:block max-h-[170px]"
              alt=""
            />
          )}
        </div>
        <p className="text-lg font-semibold text-center mb-1">{title}</p>
        {description && (
          <p className="text-sm text-muted-foreground text-center max-w-xs mx-auto mb-5">
            {description}
          </p>
        )}
        {actionLabel && actionHref && (
          <div className="flex justify-center mt-5">
            <Button asChild size="sm"><Link href={actionHref}>{actionLabel}</Link></Button>
          </div>
        )}
        {actionLabel && onAction && (
          <div className="flex justify-center mt-5">
            <Button size="sm" onClick={onAction}>{actionLabel}</Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
