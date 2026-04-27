// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/page.tsx
'use client'

import { Badge, Skeleton } from '@atlas/ui'
import { UserHero } from '@/partials/common/user-hero'
import { Hash, MapPin, Calendar, Briefcase } from 'lucide-react'
import { PersonnelAvatar } from '@/components/common/personnel-avatar'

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

  const { personnel, monthlyPayroll, netPay } = item

  const image = (
    <PersonnelAvatar size="xl" className="border-3 border-primary" />
  )

  const info = [
    { label: `کد پرسنلی: ${personnel.personnelCode}`, icon: Hash },
    { label: `${monthNames[monthlyPayroll.month - 1]} ${monthlyPayroll.year}`, icon: Calendar },
    { label: monthlyPayroll.contract.name, icon: Briefcase },
    { label: monthlyPayroll.contract.city, icon: MapPin },
  ]

  return (
    <UserHero
      image={image}
      name={`${personnel.firstName} ${personnel.lastName}`}
      info={info}
    />
  )
}

export default PayrollItemHero
