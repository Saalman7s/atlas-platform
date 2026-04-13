import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'فعال', USED: 'استفاده‌شده', EXPIRED: 'منقضی', CANCELLED: 'لغو شده',
}
const STATUS_VARIANTS: Record<string, 'success' | 'secondary' | 'warning' | 'destructive'> = {
  ACTIVE: 'success', USED: 'secondary', EXPIRED: 'warning', CANCELLED: 'destructive',
}

interface IntroItem {
  id: string
  personnel?: { firstName: string; lastName: string } | null
  status: string
  monthlyLimit: unknown
}

interface Props {
  totalApproved: number
  creditCount: number
  recentCredits: IntroItem[]
}

export function SupplierCreditsCard({ totalApproved, creditCount, recentCredits }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>معرفی‌نامه‌ها</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="text-2xl font-bold text-foreground">{creditCount.toLocaleString('fa-IR')}</div>
            <div className="text-xs text-muted-foreground mt-1">کل معرفی‌نامه‌ها</div>
          </div>
          <div className="rounded-lg bg-primary/10 p-3 text-center">
            <div className="text-base font-bold text-primary leading-tight">{formatCurrency(totalApproved)}</div>
            <div className="text-xs text-muted-foreground mt-1">مجموع سقف فعال</div>
          </div>
        </div>
        {recentCredits.length > 0 && (
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-2">آخرین معرفی‌نامه‌ها</div>
            <div className="space-y-2">
              {recentCredits.slice(0, 5).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2">
                  <span className="text-sm text-foreground truncate">
                    {c.personnel ? `${c.personnel.firstName} ${c.personnel.lastName}` : '—'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-muted-foreground">{formatCurrency(Number(c.monthlyLimit ?? 0))}</span>
                    <Badge variant={STATUS_VARIANTS[c.status] ?? 'secondary'} appearance="light" size="sm">
                      {STATUS_LABELS[c.status] ?? c.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
