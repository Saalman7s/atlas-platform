'use client'

import { Badge, Card, CardContent, CardHeader, CardHeading, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import type { TopProductRow } from '../types'

interface Props { rows: TopProductRow[] }

export function TopProductsTable({ rows }: Props) {
  const { formatMoney: fmt } = useMoney()
  // نمایش ستون اشانتیون فقط وقتی حداقل یک سطر دارای اشانتیون باشد
  const hasFreebies = rows.some((r) => r.freebieQty > 0)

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
                {hasFreebies && <TableHead className="text-end">اشانتیون</TableHead>}
                <TableHead className="text-end">جمع مبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.productId}>
                  <TableCell className="text-sm">{row.productName}</TableCell>
                  <TableCell className="text-end font-mono text-sm">{row.qty.toLocaleString('en-US')}</TableCell>
                  {hasFreebies && (
                    <TableCell className="text-end text-sm">
                      {row.freebieQty > 0 ? (
                        <Badge variant="info">{row.freebieQty.toLocaleString('en-US')}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  )}
                  <TableCell className="text-end font-mono text-sm">{fmt(row.totalAmount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
