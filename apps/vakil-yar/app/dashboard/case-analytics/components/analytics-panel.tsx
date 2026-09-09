'use client'

import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
  SampleDataNotice,
  StatTile,
} from '@atlas/ui'
import {
  caseComplexBreakdown, caseResultBreakdown, caseStatusBreakdown, caseTypeBreakdown, caseYearTrend,
} from '@/lib/sample-data'

const PALETTE = ['var(--color-primary)', 'var(--color-green-500)', 'var(--color-yellow-500)', 'var(--color-violet-500)', 'var(--color-destructive)', 'var(--color-cyan-500)']

const barConfig = { value: { label: 'تعداد پرونده', color: 'var(--color-primary)' } } satisfies ChartConfig
const trendConfig = {
  ورودی: { label: 'ورودی', color: 'var(--color-primary)' },
  مختومه: { label: 'مختومه', color: 'var(--color-green-500)' },
} satisfies ChartConfig

export function AnalyticsPanel() {
  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="کل پرونده‌ها" value="۹۷" hint="از ۱۴۰۱ تا امروز" />
        <StatTile label="در جریان" value="۵۹" hint="نیازمند پیگیری فعال" />
        <StatTile label="مختومه به نفع موکل" value="۲۴" tone="success" hint="نرخ موفقیت ٪۷۳" />
        <StatTile label="میانگین طول پرونده" value="۸.۲ ماه" tone="warning" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>تفکیک بر اساس نوع دعوا</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={barConfig} className="h-[260px] w-full">
              <BarChart data={caseTypeBreakdown} layout="vertical" margin={{ right: 16 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={70} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" radius={4}>
                  {caseTypeBreakdown.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>وضعیت پرونده‌ها</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={barConfig} className="h-[260px] w-full">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent />} />
                <Pie data={caseStatusBreakdown} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                  {caseStatusBreakdown.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              {caseStatusBreakdown.map((s, i) => (
                <span key={s.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="size-2.5 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
                  {s.name}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>روند ورودی و مختومه به تفکیک سال</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={trendConfig} className="h-[260px] w-full">
              <LineChart data={caseYearTrend}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={32} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="ورودی" stroke="var(--color-primary)" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="مختومه" stroke="var(--color-green-500)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>تفکیک بر اساس مجتمع قضایی</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={barConfig} className="h-[260px] w-full">
              <BarChart data={caseComplexBreakdown}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={32} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" fill="var(--color-primary)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>نتیجه‌ی پرونده‌ها</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {caseResultBreakdown.map((r, i) => (
            <StatTile
              key={r.name}
              label={r.name}
              value={String(r.value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])}
              tone={i === 0 ? 'success' : i === 2 ? 'danger' : 'default'}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
