'use client'

import { useQuery } from '@tanstack/react-query'
import { DEFAULT_TENANT_NAME } from '@/lib/organization/tenant-name-constants'

/** نام شرکت تعاونی (سازمان جاری) برای متن‌های رو به کاربر؛ تا رسیدن پاسخ، نام عمومی */
export function useTenantName(): string {
  const { data } = useQuery<{ success: boolean; data: { name: string } }>({
    queryKey: ['session-organization-name'],
    queryFn: async () => {
      const res = await fetch('/api/session/organization')
      if (!res.ok) throw new Error('خطا در دریافت نام سازمان')
      return res.json()
    },
    staleTime: 1000 * 60 * 60,
  })
  return data?.data?.name || DEFAULT_TENANT_NAME
}
