// Source: apps/mizban/app/dashboard/guests/groups/[id]/_components/group-vehicles-card.tsx (الگوی کارت لیستی + دکمه‌ی افزودن)
'use client'

import { useState } from 'react'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { depositStatusLabels } from '@/bonyad/lib/hosting/constants/deposit'
import { useGroupDeposits } from '@/bonyad/hooks/use-reception'
import { useReturnDeposit } from '@/bonyad/hooks/use-deposits'
import { DepositFormDialog } from '@/app/dashboard/hosting/deposits/_components/deposit-form-dialog'

interface DepositItem {
  id: string
  title: string
  quantity: number
}

interface DepositRow {
  id: string
  receiptNumber: number
  depositorName: string
  status: string
  items: DepositItem[]
}

export function GroupDepositsCard({ groupId }: { groupId: string }) {
  const [showForm, setShowForm] = useState(false)
  const { data, isLoading } = useGroupDeposits(groupId, { all: true })
  const deposits: DepositRow[] = data?.data?.items ?? []
  const returnMutation = useReturnDeposit()

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>امانات ({deposits.length})</CardTitle>
        </CardHeading>
        <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(true)}>
          <KeenIcon icon="plus" className="me-1 text-xs" />
          افزودن امانت
        </Button>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {isLoading ? (
          <p className="text-center text-sm text-secondary-foreground">در حال بارگذاری...</p>
        ) : deposits.length === 0 ? (
          <p className="text-center text-sm text-secondary-foreground">امانتی برای این گروه ثبت نشده است</p>
        ) : (
          <ul className="space-y-2">
            {deposits.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-border px-3 py-2 text-sm">
                <span className="font-mono text-xs text-secondary-foreground">#{d.receiptNumber}</span>
                <span className="font-medium">{d.depositorName}</span>
                <span className="text-secondary-foreground">
                  {d.items.map((i) => `${i.title} × ${i.quantity}`).join('، ')}
                </span>
                <Badge variant={d.status === 'STORED' ? 'primary' : 'secondary'}>{depositStatusLabels[d.status]}</Badge>
                {d.status === 'STORED' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="ms-auto"
                    disabled={returnMutation.isPending}
                    onClick={() => returnMutation.mutate(d.id)}
                  >
                    برگشت
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <DepositFormDialog open={showForm} onOpenChange={setShowForm} groupId={groupId} />
    </Card>
  )
}
