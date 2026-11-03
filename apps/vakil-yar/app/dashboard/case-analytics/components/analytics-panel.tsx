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
  StatTile,
} from '@atlas/ui'
import type { CaseAnalytics } from '@/lib/analytics/case-analytics-service'

const PALETTE = ['var(--color-primary)', 'var(--color-green-500)', 'var(--color-yellow-500)', 'var(--color-violet-500)', 'var(--color-destructive)', 'var(--color-cyan-500)']

const barConfig = { value: { label: 'تعداد پرونده', color: 'var(--color-primary)' } } satisfies ChartConfig
const trendConfig = {
  ورودی: { label: 'ورودی', color: 'var(--color-primary)' },
  مختومه: { label: 'مختومه', color: 'var(--color-green-500)' },
} satisfies ChartConfig

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

export function AnalyticsPanel({ data }: { data: CaseAnalytics }) {
  const { totalVisible, activeCount, wonCount, wonRatePercent, avgDurationYears } = data

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="کل پرونده‌ها" value={toFa(totalVisible)} hint="قابل‌مشاهده برای شما" />
        <StatTile label="در جریان" value={toFa(activeCount)} hint="نیازمند پیگیری فعال" />
        <StatTile
          label="مختومه به نفع موکل"
          value={toFa(wonCount)}
          tone="success"
          hint={wonRatePercent == null ? 'هنوز پرونده‌ی مختومه‌ای ندارید' : `نرخ موفقیت ٪${toFa(wonRatePercent)}`}
        />
        {/* entryYear/closureYear فقط عدد سال جلالی‌اند (نه تاریخ کامل)، پس میانگین طول
            پرونده اینجا به «سال» است، نه «ماه» — انحراف عمدی از نسخه‌ی نمونه‌ی قبلی
            (رجوع به گزارش پایان S1-K). */}
        <StatTile
          label="میانگین طول پرونده"
          value={avgDurationYears == null ? '—' : `${toFa(avgDurationYears)} سال`}
          tone="warning"
          hint="فقط پرونده‌های دارای سال ورود و مختومه"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>تفکیک بر اساس نوع دعوا</CardTitle></CardHeader>
          <CardContent>
            {/* layout RTL‌پسند: برچسب دسته‌بندی راست، میله از راست به چپ.
                YAxis width=130 تا نام‌های بلند نوع دعوا کلیپ نشوند. */}
            <ChartContainer config={barConfig} className="h-[260px] w-full">
              <BarChart data={data.byType} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" tickLine={false} axisLine={false} reversed />
                <YAxis type="category" dataKey="name" orientation="right" tickLine={false} axisLine={false} width={130} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" radius={4}>
                  {data.byType.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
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
                <Pie data={data.byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                  {data.byStatus.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              {data.byStatus.map((s, i) => (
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
              <LineChart data={data.yearTrend}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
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
            {/* interval={0} چون اسم مجتمع‌های قضایی بلند است و Recharts بدون آن بعضی
                برچسب‌های محور را برای جلوگیری از هم‌پوشانی حذف می‌کند — عدد ستون‌ها درست
                بود، فقط برچسب گم می‌شد. */}
            <ChartContainer config={barConfig} className="h-[300px] w-full">
              <BarChart data={data.byComplex} margin={{ bottom: 32 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="name" tickLine={false} axisLine={false} tickMargin={8} interval={0}
                  angle={-20} textAnchor="end" height={60} tick={{ fontSize: 11 }}
                />
                <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" fill="var(--color-primary)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>تفکیک بر اساس شهر</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={barConfig} className="h-[260px] w-full">
              <BarChart data={data.byCity}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} interval={0} tick={{ fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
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
          {data.byResult.map((r) => (
            <StatTile
              key={r.name}
              label={r.name}
              value={toFa(r.value)}
              tone={r.name === 'به نفع موکل' ? 'success' : r.name === 'به ضرر موکل' ? 'danger' : 'default'}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
