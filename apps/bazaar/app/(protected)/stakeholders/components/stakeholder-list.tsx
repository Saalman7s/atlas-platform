// Source: apps/bazaar/app/(protected)/exhibitions/components/exhibition-list.tsx (کارت + Switch)
'use client'

import { useState } from 'react'
import { Badge, Button, Card, EmptyState, KeenIcon, Skeleton, Switch } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useStakeholders, useUpdateStakeholder } from '../hooks/use-stakeholders'
import { CapitalLedgerSheet } from './capital-ledger-sheet'
import { StakeholderFormSheet } from './stakeholder-form-sheet'
import type { StakeholderRow } from '../types'

export function StakeholderList() {
  const { formatMoney: fmt } = useMoney()
  const { data, isLoading } = useStakeholders(true)
  const items = data?.data.items ?? []
  const updateStakeholder = useUpdateStakeholder()
  const [editTarget, setEditTarget] = useState<StakeholderRow | null>(null)
  const [ledgerTarget, setLedgerTarget] = useState<StakeholderRow | null>(null)

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-md" />)}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="هیچ ذی‌نفعی ثبت نشده"
        description="شرکا و سرمایه‌گذارها را این‌جا تعریف کنید — خرید اعتباری بدون حداقل یک «شریک» فعال قابل تأیید نیست."
        illustration="1"
      />
    )
  }

  const totalCapital = items.reduce((sum, s) => sum + s.capitalBalance, 0)

  return (
    <>
      <StakeholderFormSheet
        open={Boolean(editTarget)}
        onOpenChange={(o) => !o && setEditTarget(null)}
        stakeholder={editTarget}
      />
      <CapitalLedgerSheet
        open={Boolean(ledgerTarget)}
        onOpenChange={(o) => !o && setLedgerTarget(null)}
        stakeholder={ledgerTarget}
      />

      <div className="space-y-3">
        <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">مجموع سرمایهٔ ثبت‌شده</span>
          <span className="font-mono font-semibold">{fmt(totalCapital)}</span>
        </Card>

        {items.map((stakeholder) => (
          <Card key={stakeholder.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground">{stakeholder.name}</span>
                  <Badge
                    variant={stakeholder.kind === 'PARTNER' ? 'primary' : 'info'}
                    appearance="light"
                    size="sm"
                  >
                    {stakeholder.kind === 'PARTNER' ? 'شریک' : 'سرمایه‌گذار'}
                  </Badge>
                  {stakeholder.kind === 'PARTNER' && stakeholder.managementSharePercent > 0 && (
                    <Badge variant="secondary" appearance="light" size="sm">
                      {stakeholder.managementSharePercent.toLocaleString('fa-IR')}٪ سهم مدیریت
                    </Badge>
                  )}
                  {!stakeholder.isActive && (
                    <Badge variant="destructive" appearance="light" size="sm">غیرفعال</Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary-foreground">
                  {stakeholder.title && <span>{stakeholder.title}</span>}
                  {stakeholder.phone && (
                    <span className="font-mono" dir="ltr">{stakeholder.phone}</span>
                  )}
                  <span className="font-mono">
                    مانده سرمایه: {fmt(stakeholder.capitalBalance)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => setLedgerTarget(stakeholder)}>
                  <KeenIcon icon="book" className="me-1.5 size-3.5" />
                  دفتر سرمایه
                </Button>
                <Button variant="outline" size="sm" onClick={() => setEditTarget(stakeholder)}>
                  <KeenIcon icon="pencil" className="me-1.5 size-3.5" />
                  ویرایش
                </Button>
                <Switch
                  checked={stakeholder.isActive}
                  aria-label={`فعال بودن ${stakeholder.name}`}
                  onCheckedChange={(checked) =>
                    updateStakeholder.mutate({ id: stakeholder.id, isActive: checked })
                  }
                />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
