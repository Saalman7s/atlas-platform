// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo1/light-sidebar/components/entry-callout.tsx
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { formatNumber } from '@/lib/utils/format'

interface ISummaryCalloutProps {
  className?: string
  income: number
  expenses: number
  net: number
}

export function SummaryCallout({ className, income, expenses, net }: ISummaryCalloutProps) {
  return (
    <Card className={`h-full ${className}`}>
      <CardContent className="p-10">
        <div className="flex flex-col justify-center gap-4">
          <h2 className="text-xl font-semibold text-mono">
            خلاصه مالی ماه جاری
          </h2>
          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted-foreground">درآمد اقساط</span>
              <span className="text-2xl font-semibold text-success">{formatNumber(income)} ﷼</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted-foreground">هزینه‌ها</span>
              <span className="text-2xl font-semibold text-warning">{formatNumber(expenses)} ﷼</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted-foreground">خالص</span>
              <span className={`text-2xl font-semibold ${net >= 0 ? 'text-success' : 'text-destructive'}`}>
                {formatNumber(net)} ﷼
              </span>
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/dashboard/reports">مشاهده گزارش کامل</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
