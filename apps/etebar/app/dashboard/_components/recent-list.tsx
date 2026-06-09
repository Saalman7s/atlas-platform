// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo1/light-sidebar/components/teams.tsx
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatNumber } from '@/lib/utils/format'
import { toJalali } from '@atlas/persian-date'

interface IRecentListProps {
  title: string
  items: Array<{
    id: string
    primaryText: string
    secondaryText?: string
    badge?: { text: string; variant: 'success' | 'warning' | 'destructive' | 'secondary' }
    amount?: number
    date?: Date
  }>
  viewAllHref: string
  emptyText?: string
}

export function RecentList({ title, items, viewAllHref, emptyText = 'داده‌ای موجود نیست' }: IRecentListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <Link href={viewAllHref} className="text-sm text-primary hover:underline ms-auto">
          مشاهده همه
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-sm font-medium truncate">{item.primaryText}</span>
                {item.secondaryText && (
                  <span className="text-xs text-muted-foreground">{item.secondaryText}</span>
                )}
                {item.date && (
                  <span className="text-xs text-muted-foreground">{toJalali(item.date)}</span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {item.amount !== undefined && (
                  <span className="text-sm font-mono font-semibold">{formatNumber(item.amount)} ﷼</span>
                )}
                {item.badge && (
                  <Badge variant={item.badge.variant} appearance="light" size="sm">
                    {item.badge.text}
                  </Badge>
                )}
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="px-5 py-8 text-sm text-center text-muted-foreground">{emptyText}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
