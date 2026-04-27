// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/page.tsx
'use client'

import { Avatar, AvatarFallback, Badge, Skeleton } from '@atlas/ui'
import { UserHero } from '@/partials/common/user-hero'
import { MapPin, Briefcase, Calendar } from 'lucide-react'

interface MonthlyPayroll {
  id: string
  month: number
  year: number
  workDays: number
  status: string
  contract: {
    id: string
    name: string
    contractNumber?: string | null
    province?: string | null
    city: string
  }
}

interface PayrollHeroProps {
  payroll: MonthlyPayroll | undefined
  isLoading: boolean
}

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  draft: { label: 'پیش‌نویس', variant: 'warning' },
  finalized: { label: 'نهایی شده', variant: 'info' },
  paid: { label: 'پرداخت شده', variant: 'success' },
}

const PayrollHero = ({ payroll, isLoading }: PayrollHeroProps) => {
  if (isLoading || !payroll) {
    return (
      <div className="bg-card py-10">
        <div className="kt-container-fixed">
          <div className="flex flex-col items-center gap-3">
            <Skeleton className="size-[100px] rounded-full" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
      </div>
    )
  }

  const config = statusConfig[payroll.status] || { label: payroll.status, variant: 'info' as const }

  const image = (
    <div className="relative">
      <Avatar className="size-[100px] rounded-full border-3 border-primary">
        <AvatarFallback className="text-2xl bg-primary/10 text-primary">
          {monthNames[payroll.month - 1].slice(0, 2)}
        </AvatarFallback>
      </Avatar>
      <div className="absolute -bottom-1 -end-1">
        <Badge variant={config.variant} appearance="light" className="h-6 px-2">
          {config.label}
        </Badge>
      </div>
    </div>
  )

  const info = [
    { label: payroll.contract.name, icon: Briefcase },
    { label: payroll.contract.city, icon: MapPin },
    { label: `${payroll.workDays} روز کاری`, icon: Calendar },
  ]

  return (
    <UserHero
      image={image}
      name={`${monthNames[payroll.month - 1]} ${payroll.year}`}
      info={info}
    />
  )
}

export default PayrollHero
