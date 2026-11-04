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
import { PaymentResultDialog } from './_components/payment-result-dialog'
import { IdentityProblemsBanner, FIX_IN_PROFILE_CODES, type IdentityProblem } from '@/components/shared/identity-problems-banner'
import { useEnrollmentStatus } from '@/hooks/use-enrollment-status'
import type { ShareEligibilityReason } from '@/lib/personnel/share-eligibility'
import type { PurchaseQuantityRule } from '@/lib/personnel/share-purchase-rules'

interface ShareData {
  personnelId: string
  quantity: number
  unitPrice: number
  issuanceFee: number
  maxQuantity: number
  totalValue: string
  // قاعدهٔ خرید بعدی — BLOCKED/EXACT/RANGE — SHAREHOLDER_REGISTER.md §۴
  purchaseRule: PurchaseQuantityRule
  profileComplete: boolean
  missingProfileFields: string[]
  shareEligibility: { ok: true } | { ok: false; reason: ShareEligibilityReason; message: string }
  identityProblems: IdentityProblem[]
  latestOpenPurchase: { status: 'AWAITING_APPROVAL' | 'REJECTED' | 'REFUNDED'; rejectReason: string | null; refundReference: string | null } | null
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
  const { data: enrollment } = useEnrollmentStatus()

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
  // کارت سهام خودش یک پیام + یک دکمهٔ «تکمیل اطلاعات» دارد؛ مشکل‌هایی که همان صفحه حلشان می‌کند دوباره در بنر نیایند
  const cardShowsCompletion =
    !!share && ((!share.shareEligibility.ok && ['PROFILE_INCOMPLETE', 'IDENTITY_UNVERIFIED', 'IDENTITY_NEEDS_REVIEW'].includes(share.shareEligibility.reason)) || !share.profileComplete)
  const bannerProblems = share
    ? cardShowsCompletion
      ? share.identityProblems.filter((p) => !FIX_IN_PROFILE_CODES.includes(p.code) && p.code !== 'NEEDS_REVIEW')
      : share.identityProblems
    : []

  return (
    <>
      {/* نتیجهٔ بازگشت از درگاه — ?payment=success|failed در payment-callback ست می‌شود */}
      <PaymentResultDialog
        awaitingApproval={share?.latestOpenPurchase?.status === 'AWAITING_APPROVAL'}
        receiptPurchaseId={
          share?.purchases.find(
            (p) => p.quantity > 0 && p.paymentMethod === 'ZIBAL' && (p.status === 'PAID' || p.status === 'AWAITING_APPROVAL'),
          )?.id
        }
      />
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
                {bannerProblems.length > 0 && <IdentityProblemsBanner problems={bannerProblems} />}
                <SharePlanCard
                  share={share}
                  purchaseClosed={enrollment?.purchaseClosed}
                  enrollmentMessage={enrollment?.message}
                />
                <SharePurchaseHistory purchases={share?.purchases ?? []} limit={5} showViewAllLink />
              </div>
            </div>
            <div className="xl:col-span-1">
              <div className="flex flex-col gap-5 lg:gap-7.5">
                <ShareInfoCards maxQuantity={share?.maxQuantity} />
              </div>
            </div>
          </div>
        )}
      </Container>
    </>
  )
}
