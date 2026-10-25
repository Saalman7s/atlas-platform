// Source: apps/bazaar/app/products/hooks/use-products.ts (الگوی useMutation + apiFetch محلی)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type {
  ActiveSponsorAgreement,
  BeneficiaryLookupResult,
  InvoiceRow,
  InvoiceStatus,
  NoBarcodeProduct,
  ProductLookupResult,
  ProductPriceResult,
} from '../types'
import { apiFetch } from '@/lib/api-fetch'
import { isLookupKeyLength } from '@/lib/sponsor/member-key'

export function useProductLookup() {
  return useMutation({
    mutationFn: (barcode: string) =>
      apiFetch<{ success: true; data: ProductLookupResult }>(
        `/api/invoices/lookup?barcode=${encodeURIComponent(barcode)}`,
      ),
  })
}

/**
 * قیمت امروزِ یک محصول با شناسه — کارت ۱۸c بند ۲: برداشتن علامت اشانتیونِ قلمِ
 * «ادامه‌دادهٔ» یک پیش‌فاکتورِ اشانتیونی، وقتی سبد قیمت کاتالوگش را نمی‌شناسد
 * (`needsServerPrice`). `useMutation` است نه `useQuery` — صدا زدنش با کلیک اپراتور
 * شروع می‌شود (یک قلمِ مشخص، نه یک کلیدِ کش‌شدنی)، نه با تغییر یک پارامتر رندر.
 */
export function useProductPrice() {
  return useMutation({
    mutationFn: (productId: string) =>
      apiFetch<{ success: true; data: ProductPriceResult }>(
        `/api/pos/product-price?productId=${encodeURIComponent(productId)}`,
      ),
  })
}

export function useNoBarcodeProductSearch(query: string) {
  return useQuery({
    queryKey: ['bazaar-pos-no-barcode-search', query],
    queryFn: () =>
      apiFetch<{ success: true; data: NoBarcodeProduct[] }>(
        `/api/pos/product-search?q=${encodeURIComponent(query)}`,
      ),
    enabled: query.trim().length > 0,
  })
}

export interface CreateInvoicePayload {
  status: Extract<InvoiceStatus, 'DRAFT' | 'CONFIRMED'>
  items: Array<{
    productId: string
    qty: number
    barcodeScanned: string | null
    /**
     * فاز ۱۹ پ۳ (OQ-5 = ب): قلم اشانتیونِ مشتری. تنها فیلد قیمتی‌ای که کلاینت می‌فرستد
     * و خودش قیمت نیست — قیمت صفر را سرور می‌سازد. فقط مدیر مجاز است؛ در غیر این صورت
     * مسیر `/api/invoices` با ۴۰۳ رد می‌کند (کارت ۱۷).
     */
    isFreebie?: boolean
  }>
  /** تخفیف دستی اپراتور روی کل فاکتور، تومان — فقط مدیر می‌تواند بفرستد */
  discount?: number
  exhibitionId?: string | null
  sponsorCompanyId?: string | null
  nationalId?: string | null
  /** نام و نام خانوادگی مشتری — اختیاری */
  customerName?: string | null
  /** شمارهٔ موبایل مشتری — اختیاری، فقط برای پیدا کردن مشتری روی فاکتورهای بعدی */
  customerPhone?: string | null
}

export function useActiveSponsors(exhibitionId: string | null) {
  return useQuery({
    queryKey: ['bazaar-pos-active-sponsors', exhibitionId],
    queryFn: () =>
      apiFetch<{ success: true; data: { items: ActiveSponsorAgreement[] } }>(
        `/api/sponsors/active?exhibitionId=${encodeURIComponent(exhibitionId!)}`,
      ),
    enabled: Boolean(exhibitionId),
  })
}

export function useBeneficiaryLookup(exhibitionId: string | null, sponsorCompanyId: string | null, nationalId: string) {
  return useQuery({
    queryKey: ['bazaar-pos-beneficiary-lookup', exhibitionId, sponsorCompanyId, nationalId],
    queryFn: () =>
      apiFetch<{ success: true; data: BeneficiaryLookupResult }>(
        `/api/sponsors/beneficiary-lookup?exhibitionId=${encodeURIComponent(exhibitionId!)}&sponsorCompanyId=${encodeURIComponent(sponsorCompanyId!)}&nationalId=${encodeURIComponent(nationalId)}`,
      ),
    // ⚠️ فقط با کلیدِ کامل استعلام می‌شود، نه با هر کاراکتر (۱۴۰۵/۰۶/۱۲).
    // قبلاً هر کلید یک درخواست می‌فرستاد و کارت «اعتبار این کد ملی» با هر حرف
    // ظاهر/ناپدید می‌شد — همان تکان‌خوردن کل UI که سعید گزارش داد.
    //
    // ۱۴۰۵/۰۶/۱۳: طول‌های مجاز دو تا شدند — کد ملی ۱۰رقمی یا شمارهٔ پرسنلی ۶رقمی
    // (`isLookupKeyLength`). شرط قبلی `>= 10` بود و شمارهٔ پرسنلی هرگز استعلام نمی‌شد.
    enabled:
      Boolean(exhibitionId) && Boolean(sponsorCompanyId) && isLookupKeyLength(nationalId),
    retry: false,
  })
}

/** بدنهٔ ذخیرهٔ خودکار — همان شکل CreateInvoicePayload منهای status، به‌علاوهٔ شناسهٔ تب */
export interface AutosavePayload extends Omit<CreateInvoicePayload, 'status'> {
  tabId: string
  customerPhone?: string | null
}

/**
 * ذخیرهٔ خودکار سبد (هر دقیقه). عمداً ساکت است: نه toast موفقیت، نه toast خطا — این کار
 * پس‌زمینه است و اپراتورِ وسط فروش نباید با پیام شبکه حواسش پرت شود. خطا فقط در کنسول.
 */
export function useAutosaveDraft() {
  return useMutation({
    mutationFn: (payload: AutosavePayload) =>
      apiFetch<{ success: true; data: InvoiceRow }>('/api/invoices/autosave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onError: (err: Error) => console.warn('[pos] ذخیرهٔ خودکار ناموفق بود:', err.message),
  })
}

/** پاک کردن پیش‌نویسِ ذخیرهٔ خودکارِ این تب — بعد از ثبت واقعی فاکتور */
export function useClearAutosaveDraft() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (tabId: string) =>
      apiFetch(`/api/invoices/autosave?tabId=${encodeURIComponent(tabId)}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bazaar-invoices'] }),
    onError: (err: Error) => console.warn('[pos] پاک‌کردن پیش‌نویس ناموفق بود:', err.message),
  })
}

/** حذف پیش‌فاکتوری که در صفحهٔ فروش «ادامه» داده شد، بعد از ثبت مجددش */
export function useDiscardDraft() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (invoiceId: string) =>
      apiFetch(`/api/invoices/${invoiceId}/discard`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bazaar-invoices'] }),
    onError: (err: Error) => console.warn('[pos] حذف پیش‌فاکتور قبلی ناموفق بود:', err.message),
  })
}

/** یک فاکتور کامل — برای «ادامه خرید» که اقلامش باید به سبد برگردد */
export function useInvoiceForResume(invoiceId: string | null) {
  return useQuery({
    queryKey: ['bazaar-invoice-resume', invoiceId],
    queryFn: () => apiFetch<{ success: true; data: InvoiceRow }>(`/api/invoices/${invoiceId!}`),
    enabled: Boolean(invoiceId),
    staleTime: Infinity,
    retry: false,
  })
}

export function useCreateInvoice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateInvoicePayload) =>
      apiFetch<{ success: true; data: InvoiceRow }>('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['bazaar-invoices'] })
      const label = res.data.status === 'DRAFT' ? 'پیش‌فاکتور' : 'فاکتور'
      // پیوست ۱ بند ۱-۵: یادآوری امضای فرم کاغذی، تکرارشده در پیام موفقیت
      if (res.data.sponsorAmount > 0) {
        toast.success(`${label} شمارهٔ ${res.data.number} ثبت شد — فرم کاغذی طرح را امضا بگیرید`)
      } else {
        toast.success(`${label} شمارهٔ ${res.data.number} ثبت شد`)
      }
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
