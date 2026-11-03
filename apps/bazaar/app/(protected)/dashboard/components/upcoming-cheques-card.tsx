'use client'

// چک‌های سررسید نزدیک — بک‌اند ندارد، نمونه (بخش ۸ سند: مرز داده).
import { Card, CardContent, CardHeader, CardHeading, CardToolbar, ComingSoonBadge, Badge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { useMoney } from '@/hooks/use-money'
import { sampleUpcomingCheques, CHEQUE_STATUS_LABEL } from '@/lib/sample-data'

export function UpcomingChequesCard() {
  const { formatMoney: fmt } = useMoney()

  return (
    <Card>
      <CardHeader>
        <CardHeading>چک‌های سررسید نزدیک</CardHeading>
        <CardToolbar>
          <ComingSoonBadge expectedSprint="۲۴" />
        </CardToolbar>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>طرف حساب</TableHead>
              <TableHead>سررسید</TableHead>
              <TableHead className="text-end">مبلغ</TableHead>
              <TableHead>وضعیت</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sampleUpcomingCheques.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-sm">{c.party}</TableCell>
                <TableCell className="text-xs">{toJalali(c.dueDate)}</TableCell>
                <TableCell className="text-end font-mono text-sm">{fmt(c.amount)}</TableCell>
                <TableCell>
                  <Badge variant="secondary" appearance="light" size="sm">{CHEQUE_STATUS_LABEL[c.status]}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
