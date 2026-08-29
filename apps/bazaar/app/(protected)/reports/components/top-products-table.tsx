'use client'

import { Card, CardContent, CardHeader, CardHeading, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
import type { TopProductRow } from '../types'

interface Props { rows: TopProductRow[] }

export function TopProductsTable({ rows }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardHeading>پرفروش‌ترین کالاها</CardHeading>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">داده‌ای در این بازه ثبت نشده است.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>کالا</TableHead>
                <TableHead className="text-end">تعداد</TableHead>
                <TableHead className="text-end">جمع مبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.productId}>
                  <TableCell className="text-sm">{row.productName}</TableCell>
                  <TableCell className="text-end font-mono text-sm">{row.qty.toLocaleString('en-US')}</TableCell>
                  <TableCell className="text-end font-mono text-sm">{formatToman(row.totalAmount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
