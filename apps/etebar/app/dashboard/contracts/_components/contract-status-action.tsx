'use client'

import { useState } from 'react'
import { useChangeContractStatus } from '@/hooks/use-contracts'
import { Button } from '@atlas/ui'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { contractStatusLabels, CONTRACT_STATUS_TRANSITIONS } from '@/lib/constants/contract'

export function ContractStatusAction({ id, currentStatus }: { id: string; currentStatus: string }) {
  const changeStatus = useChangeContractStatus()
  const transitions = CONTRACT_STATUS_TRANSITIONS[currentStatus] ?? []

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
        {transitions.map((s) => (
          <DropdownMenuItem key={s} onClick={() => changeStatus.mutateAsync({ id, status: s })}>
            {contractStatusLabels[s] ?? s}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
