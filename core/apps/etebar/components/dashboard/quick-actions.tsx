import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'

const actions = [
  { title: 'تخصیص اعتبار جدید', icon: 'wallet', href: '/dashboard/credits/assign', variant: 'primary' as const },
  { title: 'ثبت پرسنل جدید', icon: 'user-plus', href: '/dashboard/personnel/create', variant: 'outline' as const },
  { title: 'اقساط معوق', icon: 'notification-bing', href: '/dashboard/installments/overdue', variant: 'destructive' as const },
  { title: 'گزارش مالی', icon: 'chart-pie-simple', href: '/dashboard/reports/financial', variant: 'outline' as const },
]

export function QuickActions() {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-foreground mb-4">دسترسی سریع</h3>
      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => (
          <Link key={action.href} href={action.href}>
            <Button
              variant={action.variant}
              className="w-full flex items-center gap-2 justify-start h-10"
            >
              <KeenIcon icon={action.icon} className="text-base" />
              <span className="text-sm">{action.title}</span>
            </Button>
          </Link>
        ))}
      </div>
    </Card>
  )
}
