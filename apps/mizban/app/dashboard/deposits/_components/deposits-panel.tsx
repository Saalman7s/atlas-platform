// Source: apps/mizban/app/dashboard/reception/_components/reception-panel.tsx
'use client'

import { useState } from 'react'
import { DepositForm } from './deposit-form'
import { DepositCreatedCard } from './deposit-created-card'
import { DepositReturnPanel } from './deposit-return-panel'
import { DepositsTable } from './deposits-table'

type CreatedDeposit = { id: string; receiptNumber: number }

export function DepositsPanel({ eventName }: { eventName: string }) {
  const [created, setCreated] = useState<CreatedDeposit | null>(null)

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">دوره‌ی جاری: {eventName}</p>
      <DepositReturnPanel />
      {created && <DepositCreatedCard deposit={created} />}
      <DepositForm onSuccess={setCreated} />
      <DepositsTable />
    </div>
  )
}
