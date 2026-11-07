'use client'

// بدهکاران بزرگ — بک‌اند ندارد، نمونه (بخش ۸ سند: مرز داده). پیش‌نیازش صفحهٔ مشتریان است.
import { Card, CardContent, CardHeader, CardHeading, CardToolbar, ComingSoonBadge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { sampleTopDebtors } from '@/lib/sample-data'

export function TopDebtorsCard() {
  const { formatMoney: fmt } = useMoney()

  return (
    <Card>
      <CardHeader>
        <CardHeading>بدهکاران بزرگ</CardHeading>
        <CardToolbar>
          <ComingSoonBadge expectedSprint="۲۴" />
        </CardToolbar>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>مشتری</TableHead>
              <TableHead className="text-end">مانده حساب</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sampleTopDebtors.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-sm">{c.name}</TableCell>
                <TableCell className="text-end font-mono text-sm">{fmt(c.openBalance)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
