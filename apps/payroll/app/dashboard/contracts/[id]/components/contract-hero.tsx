// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/page.tsx
'use client'

import { Building2, MapPin, Hash, Users } from 'lucide-react'
import { UserHero } from '@/partials/common/user-hero'
import { Avatar, AvatarFallback, Badge, Skeleton } from '@atlas/ui'
import type { PayrollContract } from '@atlas/database/payroll'

interface ContractHeroProps {
  contract: PayrollContract & {
    managerUser?: { name: string; email: string } | null
    _count?: { personnel: number; monthlyPayrolls: number }
  }
  isLoading: boolean
}

const ContractHero = ({ contract, isLoading }: ContractHeroProps) => {
  if (isLoading || !contract) {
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

  const image = (
    <div className="relative">
      <Avatar className="size-[100px] rounded-full border-3 border-primary">
        <AvatarFallback className="text-2xl bg-primary/10 text-primary">
          {contract.city || 'پیمان'}
        </AvatarFallback>
      </Avatar>
      {contract.isActive && (
        <div className="absolute -bottom-1 -end-1">
          <Badge variant="success" className="h-6 px-2">
            فعال
          </Badge>
        </div>
      )}
    </div>
  )

  const info = [
    { label: contract.contractNumber || 'بدون شماره', icon: Hash },
    { label: contract.city || 'نامشخص', icon: MapPin },
    ...(contract._count?.personnel
      ? [{ label: `${contract._count.personnel} پرسنل`, icon: Users }]
      : []),
  ]

  return <UserHero image={image} name={contract.name} info={info} />
}

export default ContractHero
