'use client'

import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  KeenIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
  SampleDataNotice,
  comingSoonToast,
  StatTile,
} from '@atlas/ui'
import { financeMonthlyTrend, sampleTransactions } from '@/lib/sample-data'

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
const rial = (n: number) => toFa(n.toLocaleString('en-US')) + ' ریال'

const chartConfig = {
  درآمد: { label: 'درآمد', color: 'var(--color-green-500)' },
  هزینه: { label: 'هزینه', color: 'var(--color-destructive)' },
} satisfies ChartConfig

export function FinancePanel() {
  const [filter, setFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL')

  const rows = useMemo(
    () => (filter === 'ALL' ? sampleTransactions : sampleTransactions.filter((t) => t.type === filter)),
    [filter],
  )

  const income = sampleTransactions.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0)
  const expense = sampleTransactions.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0)

  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="درآمد شهریور" value={rial(income)} tone="success" />
        <StatTile label="هزینه شهریور" value={rial(expense)} tone="danger" />
        <StatTile label="مانده" value={rial(income - expense)} tone="success" hint="درآمد منهای هزینه" />
        <StatTile label="مطالبات وصول‌نشده" value={rial(95_000_000)} tone="warning" hint="۳ موکل" />
      </div>

      <Card>
        <CardHeader><CardTitle>روند شش‌ماهه (میلیون ریال)</CardTitle></CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[240px] w-full">
            <AreaChart data={financeMonthlyTrend}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={40} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area type="monotone" dataKey="درآمد" stroke="var(--color-green-500)" fill="var(--color-green-500)" fillOpacity={0.15} strokeWidth={2} />
              <Area type="monotone" dataKey="هزینه" stroke="var(--color-destructive)" fill="var(--color-destructive)" fillOpacity={0.12} strokeWidth={2} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle>تراکنش‌ها</CardTitle>
          <div className="flex items-center gap-2">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
              <TabsList size="sm">
                <TabsTrigger value="ALL">همه</TabsTrigger>
                <TabsTrigger value="INCOME">درآمد</TabsTrigger>
                <TabsTrigger value="EXPENSE">هزینه</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button size="sm" variant="outline" onClick={() => comingSoonToast('ثبت تراکنش')}>
              <KeenIcon icon="plus" /> ثبت
            </Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>تاریخ</TableHead>
                <TableHead>شرح</TableHead>
                <TableHead>دسته</TableHead>
                <TableHead>موکل</TableHead>
                <TableHead>پرونده</TableHead>
                <TableHead className="text-end">مبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap text-xs">{t.date}</TableCell>
                  <TableCell className="text-sm font-medium">{t.title}</TableCell>
                  <TableCell><Badge variant="secondary" appearance="light" size="sm">{t.category}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{t.client}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{t.caseRef}</TableCell>
                  <TableCell className={`text-end whitespace-nowrap text-sm font-medium ${t.type === 'INCOME' ? 'text-[var(--color-success-accent,var(--color-green-600))]' : 'text-destructive'}`}>
                    {t.type === 'INCOME' ? '+' : '−'} {rial(t.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
