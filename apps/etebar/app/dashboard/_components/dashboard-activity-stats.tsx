import { Card, CardContent } from '@/components/ui/card'
import { Users, Building2, FileText, CreditCard, ReceiptText, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

interface Props {
  stats: {
    personnel: number
    suppliers: number
    contracts: number
    credits: number
    installments: number
    overdue: number
  }
}

export function DashboardActivityStats({ stats }: Props) {
  const items = [
    { label: 'پرداخت انتظار', value: stats.installments, unit: 'قسط', color: 'text-primary', icon: ReceiptText, href: '/dashboard/installments' },
    { label: 'معوق', value: stats.overdue, unit: 'قسط', color: 'text-destructive', icon: AlertTriangle, href: '/dashboard/installments?status=OVERDUE' },
    { label: 'تأمین‌کنندگان', value: stats.suppliers, unit: 'فروشگاه', color: 'text-success', icon: Building2, href: '/dashboard/suppliers' },
    { label: 'اعتبار فعال', value: stats.credits, unit: 'درخواست', color: 'text-warning', icon: CreditCard, href: '/dashboard/credits' },
  ]
  return (
    <Card className="h-full">
      <CardContent className="flex items-center flex-wrap divide-x divide-x-border rtl:divide-x-reverse">
        {items.map((item) => (
          <Link key={item.label} href={item.href} className="flex-1 min-w-[120px] px-5 py-4 text-center hover:bg-accent/50 transition-colors">
            <div className={`text-4xl font-medium ${item.color}`}>{item.value.toLocaleString('fa-IR')}</div>
            <div className="text-xs text-muted-foreground mt-1">{item.unit}</div>
            <div className="text-xs font-medium text-foreground mt-0.5">{item.label}</div>
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}
