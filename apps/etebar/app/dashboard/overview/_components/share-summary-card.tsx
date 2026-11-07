import Link from 'next/link'
import { PieChart } from 'lucide-react'
import { Button, Card, CardContent, CardFooter } from '@atlas/ui'
import { formatNumber } from '@/lib/utils/format'

interface IShareSummaryCardProps {
  title: string
  quantity: number
  /** ارزش به ریال؛ اگر نیامد نمایش داده نمی‌شود */
  valueRial?: number
  href: string
  footerLabel: string
  className?: string
}

/** کارت اول خانه‌ی داشبورد — موجودی سهام (پنل شخصی) یا جمع سهام تعاونی (مدیر). */
export function ShareSummaryCard({ title, quantity, valueRial, href, footerLabel, className }: IShareSummaryCardProps) {
  return (
    <Card className={`h-full ${className ?? ''}`}>
      <CardContent className="flex h-full flex-col justify-between gap-6 p-6">
        <div className="flex items-center gap-2 text-muted-foreground">
          <PieChart className="size-6" />
          <span className="text-sm font-normal">{title}</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-4xl font-semibold text-mono">{formatNumber(quantity)}</span>
          <span className="text-sm font-normal text-muted-foreground">سهم</span>
          {valueRial != null && quantity > 0 && (
            <span className="mt-2 text-sm text-secondary-foreground">ارزش: {formatNumber(valueRial / 10)} تومان</span>
          )}
        </div>
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href={href}>{footerLabel}</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
