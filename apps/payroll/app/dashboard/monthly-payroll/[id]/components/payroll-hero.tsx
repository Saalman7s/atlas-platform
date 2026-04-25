// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-hero.tsx
'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keen-icon'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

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
  const Loading = () => {
    return (
      <div className="flex items-center gap-5 mb-5">
        <Skeleton className="size-14 rounded-lg" />
        <div className="space-y-1">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-60" />
        </div>
      </div>
    )
  }

  const Content = () => {
    if (!payroll) return null

    const [showCopied, setShowCopied] = useState(false)

    const handleIdCopy = () => {
      navigator.clipboard.writeText(payroll.id)
      setShowCopied(true)
      setTimeout(() => {
        setShowCopied(false)
      }, 2000)
    }

    const config = statusConfig[payroll.status] || { label: payroll.status, variant: 'info' as const }

    return (
      <div className="flex items-center gap-5 mb-5">
        <div className="flex items-center justify-center size-14 rounded-lg bg-primary/10">
          <KeenIcon icon="calendar" className="size-7 text-primary" />
        </div>
        <div className="space-y-px">
          <div className="font-medium text-base">
            {monthNames[payroll.month - 1]} {payroll.year}
          </div>
          <div className="text-muted-foreground text-sm">
            {payroll.contract.name}
            {payroll.contract.province && ` — ${payroll.contract.province}`}
            {payroll.contract.city && ` — ${payroll.contract.city}`}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={config.variant} appearance="light" size="sm">
              {config.label}
            </Badge>
            <TooltipProvider>
              <Tooltip delayDuration={50}>
                <TooltipTrigger className="cursor-pointer">
                  <Badge
                    variant="secondary"
                    className="gap-1.5 px-2 py-0.5"
                    onClick={handleIdCopy}
                  >
                    <span>ID: {payroll.id.slice(0, 8)}</span>
                    {showCopied && <Check className="text-success size-3" />}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent className="text-xs">
                  کلیک برای کپی
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </div>
    )
  }

  return isLoading || !payroll ? <Loading /> : <Content />
}

export default PayrollHero
