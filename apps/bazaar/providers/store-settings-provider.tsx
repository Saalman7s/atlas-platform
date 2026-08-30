// فاز ۱۵: تنظیمات فروشگاه یک بار خوانده می‌شود و همهٔ صفحه‌ها از همین‌جا می‌خوانند.
// بدون این، هر صفحه‌ای که به «آیا طرح شرکت پشتیبان روشن است؟» نیاز داشت باید خودش یک
// کوئری می‌زد و منو یک لحظه با تنظیمات اشتباه رندر می‌شد.
'use client'

import { createContext, useContext } from 'react'
import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-fetch'
import { DEFAULT_STORE_SETTINGS, type StoreSettings } from '@/lib/store-settings'

export const STORE_SETTINGS_KEY = ['bazaar-store-settings'] as const

interface StoreSettingsContextValue {
  settings: StoreSettings
  isLoading: boolean
}

const StoreSettingsContext = createContext<StoreSettingsContextValue>({
  settings: DEFAULT_STORE_SETTINGS,
  isLoading: true,
})

export function StoreSettingsProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession()
  const { data, isLoading } = useQuery({
    queryKey: STORE_SETTINGS_KEY,
    queryFn: () => apiFetch<{ success: true; data: StoreSettings }>('/api/settings'),
    // ⚠️ این provider ریشهٔ کل اپ است، پس روی صفحهٔ ورود هم رندر می‌شود. بدون این شرط،
    // آن‌جا یک ۴۰۱ می‌گرفت و QueryCache سراسری یک toast «دسترسی غیرمجاز» روی فرم ورود
    // نشان می‌داد.
    enabled: status === 'authenticated',
    // تنظیمات فروشگاه در طول یک شیفت عملاً عوض نمی‌شود؛ هر ناوبری نباید دوباره بخواندش
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  return (
    <StoreSettingsContext.Provider
      value={{ settings: data?.data ?? DEFAULT_STORE_SETTINGS, isLoading }}
    >
      {children}
    </StoreSettingsContext.Provider>
  )
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext)
}
