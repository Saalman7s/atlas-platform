'use client'

import { Card, CardContent, CardHeader, CardHeading, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import type { PaymentBreakdownRow, PaymentMethod } from '../types'

const METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'نقدی',
  CARD_READER: 'کارتخوان',
  CARD_TRANSFER: 'کارت به کارت',
}

interface Props { rows: PaymentBreakdownRow[] }

export function PaymentBreakdownTable({ rows }: Props) {
  const { formatMoney: fmt } = useMoney()

  return (
    <Card>
      <CardHeader>
        <CardHeading>تفکیک روش پرداخت</CardHeading>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">پرداختی در این بازه ثبت نشده است.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>روش پرداخت</TableHead>
                <TableHead className="text-end">تعداد</TableHead>
                <TableHead className="text-end">جمع مبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.method}>
                  <TableCell className="text-sm">{METHOD_LABEL[row.method]}</TableCell>
                  <TableCell className="text-end font-mono text-sm">{row.count.toLocaleString('en-US')}</TableCell>
                  <TableCell className="text-end font-mono text-sm">{fmt(row.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
