// پیش‌نمایش تقسیم پرداخت با شرکت پشتیبان.
//
// قبلاً این محاسبه داخل `sponsor-panel.tsx` بود و نتیجه‌اش بیرون نمی‌آمد، پس کارت جمع
// فاکتور از سهم شرکت خبر نداشت و مجبور بود عدد خودش را نشان دهد. حالا صفحهٔ فروش یک
// بار حساب می‌کند و هم به پنل پشتیبان می‌دهد هم به کارت جمع.
'use client'

import { useMemo } from 'react'
import {
  computeSplitWithoutSponsor,
  computeSponsorSplit,
} from '@/lib/pricing/compute-sponsor-split'
import type { CartTotals } from '@/lib/pricing/compute-cart-totals'
import { useActiveSponsors, useBeneficiaryLookup } from './use-pos'
import type { ActiveSponsorAgreement, BeneficiaryLookupResult } from '../types'

export interface SponsorSplitPreview {
  /** قراردادهای فعال این نمایشگاه */
  active: ActiveSponsorAgreement[]
  /** قرارداد انتخاب‌شده */
  selected: ActiveSponsorAgreement | null
  lookup: {
    isLoading: boolean
    data: BeneficiaryLookupResult | null
  }
  /** سهم شرکت — ۰ یعنی این فروش از طرح استفاده نمی‌کند */
  sponsorAmount: number
  customerAmount: number
  eligibleAmount: number
  excessAmount: number
  remainingCeiling: number
}

export function useSponsorSplit(params: {
  enabled: boolean
  exhibitionId: string | null
  sponsorCompanyId: string | null
  nationalId: string
  totals: CartTotals
}): SponsorSplitPreview {
  const { enabled, exhibitionId, sponsorCompanyId, nationalId, totals } = params

  const activeQuery = useActiveSponsors(enabled ? exhibitionId : null)
  const active = useMemo(() => activeQuery.data?.data.items ?? [], [activeQuery.data])

  const trimmedNationalId = nationalId.trim()
  const lookupQuery = useBeneficiaryLookup(
    enabled ? exhibitionId : null,
    enabled ? sponsorCompanyId : null,
    trimmedNationalId,
  )

  const selected = active.find((i) => i.sponsorCompanyId === sponsorCompanyId) ?? null
  const beneficiary = lookupQuery.data?.data ?? null

  return useMemo(() => {
    const base = {
      active,
      selected,
      lookup: { isLoading: lookupQuery.isLoading, data: beneficiary },
    }

    if (enabled && selected && trimmedNationalId && beneficiary) {
      const split = computeSponsorSplit(
        {
          total: totals.total,
          discountAmount: totals.itemDiscount,
          planEligibleBase: totals.planEligibleBase,
        },
        beneficiary.usedCeiling,
        selected,
      )
      return { ...base, ...split }
    }

    const plain = computeSplitWithoutSponsor({
      total: totals.total,
      discountAmount: totals.itemDiscount,
    })
    return {
      ...base,
      sponsorAmount: 0,
      customerAmount: plain.customerAmount,
      eligibleAmount: 0,
      excessAmount: 0,
      remainingCeiling: 0,
    }
  }, [active, selected, lookupQuery.isLoading, beneficiary, enabled, trimmedNationalId, totals])
}
