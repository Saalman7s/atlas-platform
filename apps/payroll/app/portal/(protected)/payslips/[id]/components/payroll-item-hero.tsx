// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/page.tsx (UserHero)
'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { KeenIcon } from '@/components/ui/keen-icon'

interface PayrollItem {
  id: string
  personnel: {
    firstName: string
    lastName: string
    personnelCode: string
    nationalCode: string
  }
  monthlyPayroll: {
    month: number
    year: number
    contract: {
      name: string
      city: string
    }
  }
  netPay: number
}

interface PayrollItemHeroProps {
  item: PayrollItem | undefined
  isLoading: boolean
}

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

const PayrollItemHero = ({ item, isLoading }: PayrollItemHeroProps) => {
  if (isLoading || !item) {
    return (
      <div className="bg-card border-y border-border">
        <Container>
          <div className="flex items-center gap-5 py-5">
            <Skeleton className="size-[100px] rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-5 w-56" />
            </div>
          </div>
        </Container>
      </div>
    )
  }

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`
  }

  return (
    <div className="bg-card border-y border-border">
      <Container>
        <div className="flex flex-col lg:flex-row items-center gap-3 lg:gap-5 py-4 lg:py-5">
          <Avatar className="size-20 lg:size-[100px] border-3 border-primary shrink-0">
            <AvatarFallback className="text-3xl">
              {getInitials(item.personnel.firstName, item.personnel.lastName)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col items-center lg:items-start gap-2 text-center lg:text-start w-full">
            <h1 className="text-xl lg:text-2xl font-bold">
              {item.personnel.firstName} {item.personnel.lastName}
            </h1>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 lg:gap-4 text-xs lg:text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <KeenIcon icon="badge" className="size-4" />
                <span className="whitespace-nowrap">کد پرسنلی: {item.personnel.personnelCode}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <KeenIcon icon="profile-circle" className="size-4" />
                <span className="whitespace-nowrap">کد ملی: {item.personnel.nationalCode}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 lg:gap-4 text-xs lg:text-sm">
              <div className="flex items-center gap-1.5">
                <KeenIcon icon="calendar" className="size-4 text-muted-foreground" />
                <span className="whitespace-nowrap">
                  {monthNames[item.monthlyPayroll.month - 1]}{' '}
                  {item.monthlyPayroll.year}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <KeenIcon icon="briefcase" className="size-4 text-muted-foreground" />
                <span className="truncate max-w-[150px] lg:max-w-none">{item.monthlyPayroll.contract.name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <KeenIcon icon="geolocation" className="size-4 text-muted-foreground" />
                <span className="whitespace-nowrap">{item.monthlyPayroll.contract.city}</span>
              </div>
              <Badge variant="success" appearance="light" size="sm" className="lg:text-sm">
                خالص: {item.netPay.toLocaleString('fa-IR')}
              </Badge>
            </div>
          </div>
        </div>
      </Container>
    </div>
  )
}

export default PayrollItemHero
