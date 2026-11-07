'use client'

import { useQuery } from '@tanstack/react-query'

interface EnrollmentStatus {
  registrationClosed: boolean
  purchaseClosed: boolean
  message: string
}

/**
 * وضعیت مهلت ثبت‌نام/خرید سهام از API عمومی.
 * بدون نیاز به نشست — مسیر /api/auth/enrollment-status از بررسی احراز هویت مستثناست.
 */
export function useEnrollmentStatus() {
  return useQuery<EnrollmentStatus>({
    queryKey: ['enrollment-status'],
    queryFn: async () => {
      const res = await fetch('/api/auth/enrollment-status')
      if (!res.ok) throw new Error('خطا در دریافت وضعیت ثبت‌نام')
      return res.json()
    },
    // داده ۵ دقیقه کَش می‌ماند — مهلت در طول یک سشن تغییر نمی‌کند
    staleTime: 1000 * 60 * 5,
    // در صورت خطا شبکه، به‌جای بستن فرم، آن را باز می‌گذاریم
    placeholderData: { registrationClosed: false, purchaseClosed: false, message: '' },
  })
}
