import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { formatNumber } from '@/lib/utils/format'
import { creditStatusLabels, creditStatusVariants } from '@/lib/constants/credit'

interface Credit {
  id: string
  creditNumber: string
  status: string
  totalAmount: string
  createdAt: string
  personnel: { id: string; firstName: string; lastName: string } | null
}

export function ContractCreditsTable({ credits, contractId }: { credits: Credit[]; contractId: string }) {
  if (!credits.length) {
    return (
      <div className="py-10 text-center text-muted-foreground">
        <KeenIcon icon="wallet" className="text-3xl mb-2 mx-auto block" />
        <p className="text-sm">هیچ اعتباری برای این قرارداد ثبت نشده</p>
        <Link href={`/dashboard/credits/new?contractId=${contractId}`}>
          <Button size="sm" variant="outline" className="mt-3">
            <KeenIcon icon="plus" className="me-1" />
            تخصیص اعتبار جدید
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">شماره اعتبار</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">پرسنل</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">مبلغ (ریال)</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">وضعیت</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">تاریخ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {credits.map((c) => (
              <tr key={c.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <Link href={`/dashboard/credits/${c.id}`} className="text-primary hover:underline font-mono text-xs">{c.creditNumber}</Link>
                </td>
                <td className="px-4 py-3 font-medium">
                  {c.personnel ? (
                    <Link href={`/dashboard/personnel/${c.personnel.id}`} className="hover:text-primary">
                      {c.personnel.firstName} {c.personnel.lastName}
                    </Link>
                  ) : '—'}
                </td>
                <td className="px-4 py-3 font-mono">{formatNumber(Number(c.totalAmount))}</td>
                <td className="px-4 py-3">
                  <Badge variant={creditStatusVariants[c.status] ?? 'secondary'}>{creditStatusLabels[c.status] ?? c.status}</Badge>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleDateString('fa-IR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="p-4 border-t border-border">
        <Link href={`/dashboard/credits/new?contractId=${contractId}`}>
          <Button size="sm" variant="outline">
            <KeenIcon icon="plus" className="me-1" />
            تخصیص اعتبار جدید
          </Button>
        </Link>
      </div>
    </div>
  )
}
