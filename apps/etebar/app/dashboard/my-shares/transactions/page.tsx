// Source: ساختار ~/projects/shaback/frontend/app/(protected)/workspace/billing/basic/content.tsx
'use client'

import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { ShareSummaryStats } from '../_components/share-summary-stats'
import { SharePurchaseHistory } from '../_components/share-purchase-history'

interface ShareData {
  purchases: {
    id: string
    quantity: number
    totalAmount: string
    status: string
    paymentMethod: string
    paidAt: string | null
    createdAt: string
  }[]
}

export default function ShareTransactionsPage() {
  const { data: session } = useSession()

  const { data, isLoading } = useQuery<{ success: boolean; data: ShareData }>({
    queryKey: ['my-shares', session?.user?.id],
    queryFn: async () => {
      const res = await fetch('/api/shares/me')
      if (!res.ok) throw new Error('خطا در دریافت اطلاعات سهام')
      return res.json()
    },
    enabled: !!session,
  })

  const purchases = data?.data.purchases ?? []

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تراکنش‌های سهام</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        {isLoading ? (
          <div className="grid gap-5 lg:gap-7.5">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : (
          <div className="flex flex-col gap-5 lg:gap-7.5">
            <ShareSummaryStats purchases={purchases} />
            <SharePurchaseHistory purchases={purchases} />
          </div>
        )}
      </Container>
    </>
  )
}
