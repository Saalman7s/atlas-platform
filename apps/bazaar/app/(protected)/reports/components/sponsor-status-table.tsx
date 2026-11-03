'use client'

import { Card, CardContent, CardHeader, CardHeading, EmptyState, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import type { SponsorStatusRow } from '../types'

interface Props { rows: SponsorStatusRow[] }

export function SponsorStatusTable({ rows }: Props) {
  const { formatMoney: fmt } = useMoney()

  return (
    <Card>
      <CardHeader>
        <CardHeading>وضعیت طرح شرکت پشتیبان</CardHeading>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <EmptyState
            title="مصرفی ثبت نشده"
            description="در این بازه فاکتوری با سهم شرکت پشتیبان ثبت نشده است"
            illustration="1"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>کد ملی</TableHead>
                <TableHead>نام</TableHead>
                <TableHead>شرکت پشتیبان</TableHead>
                <TableHead className="text-end">مصرف‌شده</TableHead>
                <TableHead className="text-end">سقف قرارداد</TableHead>
                <TableHead className="text-end">درصد مصرف</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const isHigh = row.percentUsed > 80
                return (
                  <TableRow key={row.beneficiaryId} className={isHigh ? 'bg-destructive/10' : undefined}>
                    <TableCell className="font-mono text-sm" dir="ltr">{row.nationalId}</TableCell>
                    <TableCell className="text-sm">{row.fullName ?? '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{row.sponsorCompanyName}</TableCell>
                    <TableCell className="text-end font-mono text-sm">{fmt(row.usedCeiling)}</TableCell>
                    <TableCell className="text-end font-mono text-sm">{fmt(row.ceilingPerPerson)}</TableCell>
                    <TableCell className={`text-end font-mono text-sm font-medium ${isHigh ? 'text-destructive' : ''}`}>
                      {row.percentUsed.toLocaleString('en-US')}٪
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
