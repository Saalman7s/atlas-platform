'use client'

// ترکیب درآمد/هزینه — دادهٔ واقعی، از همان KPI که app/(protected)/reports می‌خواند.
import { Cell, Pie, PieChart } from 'recharts'
import { Card, CardContent, CardHeader, CardHeading, ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@atlas/ui'
import { formatToman } from '@/app/(protected)/products/lib/format'
import type { ReportKpi } from '../../reports/types'

const PALETTE = ['var(--color-primary)', 'var(--color-destructive)']

const chartConfig = {
  value: { label: 'مبلغ' },
} satisfies ChartConfig

interface Props { kpi: ReportKpi }

export function RevenueExpenseChart({ kpi }: Props) {
  const cost = Math.max(kpi.totalSales - kpi.grossProfit, 0)
  const data = [
    { name: 'سود ناخالص', value: kpi.grossProfit },
    { name: 'بهای تمام‌شدهٔ فروش', value: cost },
  ]

  return (
    <Card>
      <CardHeader>
        <CardHeading>ترکیب درآمد و هزینه</CardHeading>
      </CardHeader>
      <CardContent>
        {kpi.totalSales === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">داده‌ای در این بازه ثبت نشده است.</div>
        ) : (
          <>
            <ChartContainer config={chartConfig} className="mx-auto h-[220px] w-full max-w-[280px]">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent formatter={(v) => formatToman(Number(v))} />} />
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                  {data.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="mt-3 flex flex-wrap justify-center gap-4">
              {data.map((item, i) => (
                <span key={item.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="size-2.5 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
                  {item.name} — {formatToman(item.value)}
                </span>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
