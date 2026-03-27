import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'در انتظار', APPROVED: 'تأیید شده', REJECTED: 'رد شده', ACTIVE: 'فعال', CLOSED: 'بسته',
}
const STATUS_VARIANTS: Record<string, 'warning' | 'success' | 'destructive' | 'primary' | 'secondary'> = {
  PENDING: 'warning', APPROVED: 'success', REJECTED: 'destructive', ACTIVE: 'primary', CLOSED: 'secondary',
}

interface CreditReq {
  id: string; personnel?: { firstName: string; lastName: string } | null
  status: string; monthlyLimit: unknown; requestDate: Date
}

interface Props {
  totalApproved: number
  creditCount: number
  recentCredits: CreditReq[]
}

export function SupplierCreditsCard({ totalApproved, creditCount, recentCredits }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>اعتبارها</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <div className="text-2xl font-bold text-foreground">{creditCount.toLocaleString('fa-IR')}</div>
            <div className="text-xs text-muted-foreground mt-1">کل اعتبارها</div>
          </div>
          <div className="rounded-lg bg-primary/10 p-3 text-center">
            <div className="text-base font-bold text-primary leading-tight">{formatCurrency(totalApproved)}</div>
            <div className="text-xs text-muted-foreground mt-1">مجموع تأییدشده</div>
          </div>
        </div>
        {recentCredits.length > 0 && (
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-2">آخرین درخواست‌ها</div>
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
