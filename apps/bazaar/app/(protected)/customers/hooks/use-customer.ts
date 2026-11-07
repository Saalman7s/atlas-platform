// پوستهٔ نمایشی CRM — کارت ۰۱ (مصرف‌کننده: صفحهٔ جزئیات، کارت ۰۲).
//
// Source (الگوی hook تک‌رکورد): apps/bazaar/app/(protected)/stakeholders/hooks/use-stakeholders.ts
// (`useCapitalLedger` — همان شکل: کلید مرکب، `enabled` روی شناسه)
'use client'

import { useQuery } from '@tanstack/react-query'
import { findDemoCustomer } from '../demo-data'
import type { DemoCustomerWithInvoices } from '../types'
import { CUSTOMERS_ROOT_KEY } from './use-customers'

/**
 * یک مشتری با فاکتورهایش.
 *
 * `null` یعنی شناسه در دادهٔ نمونه نیست — مصرف‌کننده می‌تواند `notFound()` بزند.
 * عمداً throw نمی‌کند تا صفحهٔ جزئیات بین «نیافتن» و «خطای شبکه» فرق بگذارد.
 *
 * فاز ۸: queryFn → apiFetch(`/api/customers/${id}`) و حذف initialData/staleTime.
 */
export function useCustomer(id: string) {
  return useQuery<DemoCustomerWithInvoices | null>({
    queryKey: [CUSTOMERS_ROOT_KEY, 'detail', id],
    queryFn: async () => findDemoCustomer(id) ?? null,
    initialData: () => findDemoCustomer(id) ?? null,
    staleTime: Infinity,
    enabled: Boolean(id),
  })
}
