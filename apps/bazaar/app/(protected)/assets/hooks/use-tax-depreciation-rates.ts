// Source: apps/bazaar/app/(protected)/assets/hooks/use-asset-groups.ts (همان الگو)
// فاز ۲۱ — هوک کلاینت برای جدول استهلاکات مادهٔ ۱۴۹ (فقط‌خواندنی).
'use client'

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-fetch'
import { TAX_RATES_ROOT_KEY, type TaxRateListResponse } from '../types'

export function useTaxDepreciationRates() {
  return useQuery({
    queryKey: [TAX_RATES_ROOT_KEY, 'list'],
    queryFn: () => apiFetch<TaxRateListResponse>('/api/tax-depreciation-rates'),
    // داده‌ٔ مرجع است — کافی است یک‌بار بارگذاری شود
    staleTime: 5 * 60 * 1000,
    placeholderData: (prev) => prev,
  })
}
