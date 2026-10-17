// فاز ۱۷ گام ۵ — جدول تقسیم سود یک دورهٔ بسته (کارت ۱۰؛ ق۹، ق۱۰، BRIEF ت۳).
//
// Source برای الگوی کارت/جدول: apps/bazaar/app/(protected)/stakeholders/components/
// stakeholder-list.tsx و capital-ledger-sheet.tsx (ذی‌نفع + Badge نوع + مبلغ تومانی).
//
// ق۱۰: این جدول چون سهم ذی‌نفعان را نشان می‌دهد خودش هم یک سطح BRIEF ت۲ است — باید
// کنار کامپوننت کپشن استهلاک (period-pl-breakdown.tsx) بنشیند، نه جایی که آن کپشن
// دیده نشود؛ period-detail.tsx همین دو را کنار هم رندر می‌کند.
'use client'

import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  ScrollArea,
  ScrollBar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { formatToman } from '@/app/(protected)/products/lib/format'
import type { DistributionSettlement, PeriodDistributionRow } from '../../types'
import type { StakeholderKindMap } from '../hooks/use-period-detail'

const KIND_LABEL: Record<'PARTNER' | 'INVESTOR', string> = {
  PARTNER: 'شریک',
  INVESTOR: 'سرمایه‌گذار',
}

const SETTLEMENT_LABEL: Record<DistributionSettlement, string> = {
  RETAINED: 'انباشت',
  PAID: 'پرداخت‌شده',
}

export interface ProfitDistributionTableProps {
  distributions: PeriodDistributionRow[]
  kindMap: StakeholderKindMap | undefined
  /** سود خالص همان اسنپ‌شات — برای ادعای روی صفحه که Σ کل = این عدد (BRIEF ت۳/ق۴). */
  netProfit: number
}

export function ProfitDistributionTable({ distributions, kindMap, netProfit }: ProfitDistributionTableProps) {
  const sumTotal = distributions.reduce((sum, d) => sum + d.total, 0)
  const sumsMatch = sumTotal === netProfit
  // ق۹: فقط وقتی حداقل یک ردیف واقعاً جبران زیان داشته، دو ستون «جبران زیان انباشته»
  // و «قابل‌پرداخت» اضافه می‌شوند — یک جبران صفر هیچ ستونی نمی‌سازد.
  const hasLossRecovery = distributions.some((d) => d.lossRecoveryAmount > 0)

  return (
    <Card>
      <CardHeader className="flex-wrap gap-2.5">
        <CardHeading className="flex flex-col gap-1">
          <span>جدول تقسیم سود</span>
          <span className="text-xs font-normal text-muted-foreground">
            سهم هر ذی‌نفع از سود دورهٔ بسته — بر مبنای سرمایهٔ موزون (سند بند ۴-۴)
          </span>
        </CardHeading>
        {/* BRIEF ت۳/ق۴ — ادعای روی صفحه که Σ ردیف‌ها با سود خالص یکی است، نه فقط فرض. */}
        <Badge variant={sumsMatch ? 'success' : 'destructive'} appearance="light">
          Σ جمع تقسیم‌شده {formatToman(sumTotal)} — سود خالص دوره {formatToman(netProfit)}
        </Badge>
      </CardHeader>
      <CardContent className="pb-5">
        <ScrollArea>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ذی‌نفع</TableHead>
                <TableHead>سرمایهٔ موزون</TableHead>
                <TableHead>سهم مدیریت</TableHead>
                <TableHead>سهم سرمایه</TableHead>
                <TableHead>جمع سهم</TableHead>
                {hasLossRecovery && <TableHead>جبران زیان انباشته</TableHead>}
                {hasLossRecovery && <TableHead>قابل پرداخت</TableHead>}
                <TableHead>تسویه</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {distributions.map((row) => {
                const kind = kindMap?.[row.stakeholderId]
                const payable = row.total - row.lossRecoveryAmount
                return (
                  <TableRow key={row.stakeholderId}>
                    <TableCell>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate text-sm">{row.stakeholderName}</span>
                        {kind && (
                          <Badge variant={kind === 'PARTNER' ? 'primary' : 'info'} appearance="light" size="sm">
                            {KIND_LABEL[kind]}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{formatToman(row.weightedCapital)}</TableCell>
                    <TableCell className="font-mono text-sm">{formatToman(row.managementAmount)}</TableCell>
                    <TableCell className="font-mono text-sm">{formatToman(row.capitalAmount)}</TableCell>
                    <TableCell className="font-mono text-sm font-semibold">{formatToman(row.total)}</TableCell>
                    {hasLossRecovery && (
                      <TableCell className="font-mono text-sm text-destructive">
                        {row.lossRecoveryAmount > 0 ? `−${formatToman(row.lossRecoveryAmount)}` : '—'}
                      </TableCell>
                    )}
                    {hasLossRecovery && (
                      <TableCell className="font-mono text-sm font-semibold">{formatToman(payable)}</TableCell>
                    )}
                    <TableCell>
                      <Badge
                        variant={row.settlement === 'PAID' ? 'info' : 'secondary'}
                        appearance="light"
                        size="sm"
                      >
                        {SETTLEMENT_LABEL[row.settlement]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
