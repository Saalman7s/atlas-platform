// فاز ۲۴ گام ۲ / کارت ۱۷ — فهرست مقدارهای واقعی یک بُعد تفصیلی (SubsidiaryAccount).
//
// ⚠️ CRUD/فهرست ردیف‌های SubsidiaryAccount کار «گام ۵» است (STEP-2-PACK.md، بخش «آنچه
// گام ۲ نیست») — این اپ امروز هیچ endpoint ی برایش ندارد (صفر استفاده از
// db.subsidiaryAccount در کل apps/bazaar، صفر ردیف در دیتابیس dev). این هوک best-effort
// است: endpoint فرضی `/api/subsidiary-accounts` را امتحان می‌کند و اگر نبود (۴۰۴/هر
// خطای دیگر) به‌جای کرش‌کردن فیلد، فهرست خالی برمی‌گرداند — یعنی امروز فیلد یک حالت
// خالی صادق نشان می‌دهد («مقداری ثبت نشده»)، نه یک قفل خراب. وقتی گام ۵ آن endpoint را
// ساخت، این هوک و SubsidiaryValueSelect (journal-line-grid.tsx) بدون هیچ تغییری کار
// می‌کنند — این دقیقاً حد مسئولیت این کارت است، نه جای CRUD گام ۵.
'use client'

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-fetch'

export interface SubsidiaryAccountOption {
  id: string
  code: string
  name: string
}

interface SubsidiaryAccountListResponse {
  success: true
  data: { items: SubsidiaryAccountOption[] }
}

const EMPTY_RESPONSE: SubsidiaryAccountListResponse = { success: true, data: { items: [] } }

export function useSubsidiaryAccountsByType(subsidiaryTypeId: string | null) {
  return useQuery({
    queryKey: ['bazaar-subsidiary-accounts', subsidiaryTypeId],
    queryFn: async () => {
      if (!subsidiaryTypeId) return EMPTY_RESPONSE
      try {
        return await apiFetch<SubsidiaryAccountListResponse>(
          `/api/subsidiary-accounts?subsidiaryTypeId=${encodeURIComponent(subsidiaryTypeId)}`,
        )
      } catch {
        return EMPTY_RESPONSE
      }
    },
    enabled: !!subsidiaryTypeId,
    staleTime: 60_000,
    retry: false,
  })
}
