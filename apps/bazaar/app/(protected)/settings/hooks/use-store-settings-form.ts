'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import { STORE_SETTINGS_KEY } from '@/providers/store-settings-provider'
import type { StoreSettings } from '@/lib/store-settings'

export interface StoreSettingsPayload {
  storeDisplayName: string | null
  storePhone: string | null
  storeAddress: string | null
  receiptFooter: string | null
  receiptLogoUrl: string | null
  featureSponsor: boolean
  featureExhibition: boolean
  featureCapital: boolean
  featureAccounting: boolean
  featureFixedAssets: boolean
  /** فاز ۲۴ / ت۱۴-ب — فقط نمایشی، روی ساختار ذخیره‌سازی اثر ندارد */
  showCostCenterAsSubsidiary: boolean
  /** کارت ۰۴ ریال — فقط نمایشی، ذخیره و محاسبه همیشه ریال است */
  displayTomanInsteadOfRial: boolean
  tomanDisplayScope: 'INVOICE_AND_PRINT' | 'WHOLE_APP'
  cashRoundingStep: number
  /** فاز ۱۷ بخش ج — قاعدهٔ قیمت فروش. ضریب به **درصد** است: ۱۶۰ یعنی ۱.۶ برابر. */
  pricingMarkupPercent: number
  pricingThreshold: number
  pricingStepBelow: number
  pricingStepAtOrAbove: number
  /** دورهٔ جاری فروش — null یعنی «فروش عادی» بدون شرکت پشتیبان */
  activeExhibitionId: string | null
  /** پیش‌فرض ثبت محصول — null یعنی بدون پیش‌فرض */
  defaultCategoryId: string | null
  defaultSupplierId: string | null
  /** کارت ۱۷ / Q35=الف — ماژول ردیابی پارتی/سریال (فقط نمایشی، Q37=الف) */
  featureTracing: boolean
  /** کارت ۱۷ / Q30-ب — سریال در فروش اجباری (فقط وقتی featureTracing روشن است) */
  serialMandatoryAtSale: boolean
  /** کارت ۱۷ / Q31-ج=الف — تعداد روز هشدار نزدیک انقضا */
  expiryWarnDays: number
  /** کارت ۱۷ / Q18=الف — گروه افزودن سریع هایپرمارکت (باید برگ باشد) */
  quickAddCategoryId: string | null
}

export function useUpdateStoreSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: StoreSettingsPayload) =>
      apiFetch<{ success: true; data: StoreSettings }>('/api/settings', jsonBody('PATCH', payload)),
    onSuccess: (res) => {
      // کش را مستقیم می‌نویسیم تا نام فروشگاه بالای صفحه بدون رفت‌وبرگشت اضافه عوض شود
      qc.setQueryData(STORE_SETTINGS_KEY, res)
      qc.invalidateQueries({ queryKey: STORE_SETTINGS_KEY })
      toast.success('تنظیمات فروشگاه ذخیره شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
