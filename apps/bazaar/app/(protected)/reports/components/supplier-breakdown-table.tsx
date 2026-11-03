'use client'

import { Card, CardContent, CardHeader, CardHeading, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import type { SupplierBreakdownRow } from '../types'

interface Props { rows: SupplierBreakdownRow[] }

export function SupplierBreakdownTable({ rows }: Props) {
  const { formatMoney: fmt } = useMoney()

  return (
    <Card>
      <CardHeader>
        <CardHeading>تفکیک تأمین‌کننده</CardHeading>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">داده‌ای در این بازه ثبت نشده است.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>تأمین‌کننده</TableHead>
                <TableHead className="text-end">جمع فروش</TableHead>
                <TableHead className="text-end">سود</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.supplierId}>
                  <TableCell className="text-sm">{row.supplierName}</TableCell>
                  <TableCell className="text-end font-mono text-sm">{fmt(row.totalAmount)}</TableCell>
                  <TableCell className="text-end font-mono text-sm">{fmt(row.grossProfit)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
