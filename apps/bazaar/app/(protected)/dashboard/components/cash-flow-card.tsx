'use client'

// جریان نقدی — بک‌اند ندارد، نمونه (بخش ۸ سند: مرز داده).
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardHeading, CardToolbar, ComingSoonBadge, ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { sampleCashFlowForecast } from '@/lib/sample-data'

const chartConfig = {
  inflow: { label: 'ورودی', color: 'var(--color-success, var(--color-green-500))' },
  outflow: { label: 'خروجی', color: 'var(--color-destructive)' },
} satisfies ChartConfig

export function CashFlowCard() {
  // کارت ۰۹ ریال: `formatter` نمودار یک callback است و hook داخلش صدا زده
  // نمی‌شود — پس `fmt` در بدنهٔ کامپوننت گرفته و بسته می‌شود.
  const { formatMoney: fmt } = useMoney()

  return (
    <Card>
      <CardHeader>
        <CardHeading>جریان نقدی — پیش‌بینی</CardHeading>
        <CardToolbar>
          <ComingSoonBadge expectedSprint="۲۴" />
        </CardToolbar>
      </CardHeader>
      <CardContent className="pb-7.5">
        <ChartContainer config={chartConfig} className="h-[240px] w-full">
          <BarChart data={sampleCashFlowForecast}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip content={<ChartTooltipContent formatter={(v) => fmt(Number(v))} />} />
            <Bar dataKey="inflow" fill="var(--color-inflow)" radius={4} />
            <Bar dataKey="outflow" fill="var(--color-outflow)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
