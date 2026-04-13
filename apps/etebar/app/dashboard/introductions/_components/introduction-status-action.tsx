'use client'

import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { KeenIcon } from '@/components/ui/keenicons'
import { INTRODUCTION_STATUS_TRANSITIONS, introductionStatusLabels } from '@/lib/constants/introduction'
import { useUpdateIntroductionStatus } from '@/hooks/use-introductions'

export function IntroductionStatusAction({ id, currentStatus }: { id: string; currentStatus: string }) {
  const changeStatus = useUpdateIntroductionStatus()
  const transitions = INTRODUCTION_STATUS_TRANSITIONS[currentStatus] ?? []

  if (transitions.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <KeenIcon icon="arrows-circle" className="me-1.5" />
          تغییر وضعیت
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {transitions.map((status) => (
          <DropdownMenuItem key={status} onClick={() => changeStatus.mutateAsync({ id, status: status as 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED' })}>
            {introductionStatusLabels[status] ?? status}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
