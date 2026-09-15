// Source: ساختار ~/projects/shaback/frontend/app/(protected)/workspace/billing/basic/content.tsx
// (پلن basic — چون سهام شخصی یک عضو منفرده، نه یک workspace چندنفره مثل enterprise)
'use client'

import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { SharePlanCard } from './_components/share-plan-card'
import { SharePurchaseHistory } from './_components/share-purchase-history'
import { ShareInfoCards } from './_components/share-info-cards'
import type { ShareEligibilityReason } from '@/lib/personnel/share-eligibility'

interface ShareData {
  personnelId: string
  quantity: number
  unitPrice: number
  issuanceFee: number
  totalValue: string
  maxPurchasable: number
  profileComplete: boolean
  missingProfileFields: string[]
  shareEligibility: { ok: true } | { ok: false; reason: ShareEligibilityReason; message: string }
  purchases: {
    id: string
    quantity: number
    feeAmount: string
    totalAmount: string
    status: string
    paymentMethod: string
    paidAt: string | null
    createdAt: string
  }[]
}

export default function MySharesPage() {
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

  const share = data?.data

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>سهام تعاونی</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        {isLoading ? (
          <div className="grid gap-5 lg:gap-7.5">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-56 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
            <div className="xl:col-span-2">
              <div className="flex flex-col gap-5 lg:gap-7.5">
                <SharePlanCard share={share} />
                <SharePurchaseHistory purchases={share?.purchases ?? []} limit={5} showViewAllLink />
              </div>
            </div>
            <div className="xl:col-span-1">
              <div className="flex flex-col gap-5 lg:gap-7.5">
                <ShareInfoCards />
              </div>
            </div>
          </div>
        )}
      </Container>
    </>
  )
}
