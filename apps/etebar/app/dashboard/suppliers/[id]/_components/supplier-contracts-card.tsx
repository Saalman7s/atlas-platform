import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'پیش‌نویس', ACTIVE: 'فعال', EXPIRED: 'منقضی', TERMINATED: 'فسخ شده',
}
const STATUS_VARIANTS: Record<string, 'success' | 'warning' | 'secondary' | 'destructive'> = {
  DRAFT: 'secondary', ACTIVE: 'success', EXPIRED: 'warning', TERMINATED: 'destructive',
}

interface Contract {
  id: string; contractNo: string; title: string; status: string
  startDate: Date | null; endDate: Date | null; maxCreditAmount: unknown
}

interface Props {
  contracts: Contract[]
  supplierId: string
}

export function SupplierContractsCard({ contracts, supplierId }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>قراردادها</CardTitle>
        <Link href={`/dashboard/contracts?supplierId=${supplierId}`}>
          <Button variant="outline" size="sm">همه قراردادها</Button>
        </Link>
      </CardHeader>
      <CardContent className="p-0 pb-3">
        {contracts.length === 0 ? (
          <p className="text-sm text-muted-foreground px-5 py-4">قراردادی ثبت نشده است.</p>
        ) : (
          <div className="divide-y divide-border">
            {contracts.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-5 py-3 gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{c.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{c.contractNo}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-muted-foreground">{formatCurrency(Number(c.maxCreditAmount ?? 0))}</span>
                  <Badge variant={STATUS_VARIANTS[c.status] ?? 'secondary'} appearance="light" size="sm">
                    {STATUS_LABELS[c.status] ?? c.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
