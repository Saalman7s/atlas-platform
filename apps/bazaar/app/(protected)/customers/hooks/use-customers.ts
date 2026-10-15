// پوستهٔ نمایشی CRM — کارت ۰۱.
//
// 🔴 تنها مرز داده‌ی این صفحه. کامپوننت‌ها هیچ‌وقت `demo-data` را مستقیم import
// نمی‌کنند؛ فقط این hook را صدا می‌زنند. وقتی فاز ۸ باز شد، فقط بدنهٔ همین فایل
// عوض می‌شود (queryFn → apiFetch و حذف initialData) و هیچ کامپوننتی دست نمی‌خورد.
//
// Source (الگوی hook کنار صفحه): apps/bazaar/app/(protected)/stakeholders/hooks/use-stakeholders.ts
'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { demoCustomerList } from '../demo-data'
import type { CustomerListFilters, CustomerListResult, DemoCustomer } from '../types'

export const CUSTOMERS_ROOT_KEY = 'bazaar-customers-demo'

/**
 * فهرست مشتریان + KPI.
 *
 * نتیجه یک `UseQueryResult` واقعی است (نه شیء دست‌ساز شبیه آن)، پس `isLoading`،
 * `isFetching`، `error` و cache همان‌طور کار می‌کنند که در بقیهٔ اپ. `initialData`
 * چون داده محلی و همگام است: صفحه بدون پرش skeleton و با HTML کامل در SSR می‌آید.
 *
 * فاز ۸:
 *   queryFn: () => apiFetch<CustomerListResponse>('/api/customers')
 *   و دو خط initialData/staleTime حذف شوند.
 */
export function useCustomers() {
  return useQuery<CustomerListResult>({
    queryKey: [CUSTOMERS_ROOT_KEY, 'list'],
    queryFn: async () => demoCustomerList,
    initialData: () => demoCustomerList,
    staleTime: Infinity,
  })
}

/** جست‌وجو روی نام و تلفن — رقم‌های فارسی و فاصله‌ها نرمال می‌شوند. */
function normalize(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[\s‌-]/g, '')
    .toLowerCase()
    .trim()
}

export function matchesCustomer(customer: DemoCustomer, search: string): boolean {
  const needle = normalize(search)
  if (!needle) return true
  return (
    normalize(customer.name).includes(needle) ||
    normalize(customer.phone).includes(needle) ||
    normalize(customer.city).includes(needle)
  )
}

/**
 * فهرست فیلترشده. فیلتر عمداً سمت کلاینت است چون کل دادهٔ دمو یک‌جا در دست است؛
 * امضای ورودی (`CustomerListFilters`) همان چیزی است که فاز ۸ می‌تواند بی‌تغییر به
 * query-string یک API بدهد.
 */
export function useFilteredCustomers(
  customers: DemoCustomer[],
  filters: CustomerListFilters,
): DemoCustomer[] {
  return useMemo(() => {
    return customers.filter((customer) => {
      if (!matchesCustomer(customer, filters.search)) return false
      if (filters.group !== 'ALL' && customer.group !== filters.group) return false
      if (filters.balance !== 'ALL' && customer.balanceState !== filters.balance) return false
      return true
    })
  }, [customers, filters.search, filters.group, filters.balance])
}
