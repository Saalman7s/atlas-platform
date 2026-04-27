'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-hero.tsx

import { useState } from 'react'
import { Check, FileText } from 'lucide-react'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { Avatar, AvatarFallback, Badge, Skeleton, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'

interface ContractHeroProps {
  contract: any
  isLoading: boolean
}

export function ContractHero({ contract, isLoading }: ContractHeroProps) {
  const { copyToClipboard } = useCopyToClipboard()
  const [showCopied, setShowCopied] = useState(false)

  const handleIdCopy = () => {
    if (!contract?.id) return
    copyToClipboard(contract.id)
    setShowCopied(true)
    setTimeout(() => setShowCopied(false), 2000)
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-5 mb-5">
        <Skeleton className="size-14 rounded-full" />
        <div className="space-y-1">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-60" />
        </div>
      </div>
    )
  }

  if (!contract) return null

  return (
    <div className="flex items-center gap-5 mb-5">
      <Avatar className="h-14 w-14">
        <AvatarFallback className="text-xl">
          <FileText className="size-6" />
        </AvatarFallback>
      </Avatar>
      <div className="space-y-px">
        <div className="font-medium text-base">{contract.name}</div>
        <div className="text-muted-foreground text-sm flex items-center gap-3">
          {contract.province && <span>{contract.province}</span>}
          {contract.city && <span>{contract.city}</span>}
          {contract.contractNumber && <span>شماره: {contract.contractNumber}</span>}
        </div>
        <div className="flex items-center gap-2">
          <TooltipProvider>
            <Tooltip delayDuration={50}>
              <TooltipTrigger className="cursor-pointer">
                <Badge
                  variant="secondary"
                  className="gap-1.5 px-2 py-0.5"
                  onClick={handleIdCopy}
                >
                  <span>شناسه: {contract.id.slice(0, 8)}...</span>
                  {showCopied && <Check className="text-success size-3" />}
                </Badge>
              </TooltipTrigger>
              <TooltipContent className="text-xs">
                کلیک برای کپی
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <Badge variant={contract.isActive ? 'success' : 'secondary'}>
            {contract.isActive ? 'فعال' : 'غیرفعال'}
          </Badge>
          
          {contract._count?.personnel > 0 && (
            <Badge variant="outline">
              {contract._count.personnel} پرسنل
            </Badge>
          )}
        </div>
      </div>
    </div>
  )
}
