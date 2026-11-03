'use client'

import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
import { toJalali } from '@atlas/persian-date'
import { Card, CardContent, CardHeader, CardHeading, ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import type { DailyTrendPoint } from '../types'

const chartConfig = {
  amount: { label: 'فروش', color: 'var(--color-primary)' },
} satisfies ChartConfig

interface Props { data: DailyTrendPoint[] }

export function DailyTrendChart({ data }: Props) {
  // کارت ۰۹ ریال: tooltip این نمودار مبلغ را بی‌واحد نشان می‌داد. حالا از همان
  // `fmt` کارت‌های KPI همین صفحه تغذیه می‌شود تا واحد روی یک صفحه دوتا نشود.
  const { formatMoney: fmt } = useMoney()
  const chartData = data.map((point) => ({ ...point, label: toJalali(point.date) }))

  return (
    <Card>
      <CardHeader>
        <CardHeading>روند فروش روزانه</CardHeading>
      </CardHeader>
      <CardContent className="pb-7.5">
        {chartData.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">داده‌ای در این بازه ثبت نشده است.</div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[260px] w-full">
            <BarChart data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => fmt(Number(v))} />} />
              <Bar dataKey="amount" fill="var(--color-amount)" radius={4} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
