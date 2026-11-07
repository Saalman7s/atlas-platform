// Source: apps/bazaar/app/(protected)/assets/hooks/use-asset-groups.ts (همان الگوی
// «هوک دادهٔ مرجع فرم» — useQuery خالی از جهش، با enabled)
// فاز ۱۹ کارت ۱۵ — دادهٔ مرجعی که فرم «ثبت نتیجه» لازم دارد.
//
// هیچ‌کدام از این مسیرها تازه نیست و هیچ‌کدام مال این کارت نیست — فقط خوانده می‌شوند:
//   /api/suppliers                         (فهرست تخت فعال — پ۱۲ و پ۳)
//   /api/purchase-invoices?status=CONFIRMED (انتخاب فاکتور — پ۴ و پ۳)
//   /api/purchase-invoices/[id]             (اقلام همان فاکتور — پ۴)
//   /api/production-orders/[id]             (رسیدن به recipeId از زنجیرهٔ سند تولید — پ۵)
//   /api/recipes/[id]                       (ورودی‌های امروز فرمول، برای پیش‌پر کردن فرم)
//
// 🔴 چرا پنج مسیر و نه یک endpoint تازه: پنج نوع نتیجه پنج دادهٔ مرجع متفاوت لازم
// دارند و هر پنج مسیر از قبل همان گیت `requireAdmin` را دارند. ساختن یک مسیر
// «refs-for-discrepancy» تازه خارج از مسیرهای این کارت بود (جدول مالکیت PACK.md:
// app/api/** مال کارت‌های دیگری است)، و هر پنج فراخوان هم فقط وقتی اجرا می‌شود که
// کاربر همان نوع نتیجه را انتخاب کرده باشد (`enabled`), نه با باز شدن Sheet.
'use client'

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-fetch'
import type { ProductionOrderRow, RecipeRow } from '@/app/(protected)/production/types'
import type { PurchaseInvoiceRow, PurchaseListResponse } from '@/app/(protected)/purchases/types'

const REFS_ROOT_KEY = 'bazaar-inventory-discrepancies-refs'

export interface SupplierOption {
  id: string
  name: string
}

/** حالت بی‌`page` مسیر /api/suppliers: آرایهٔ تخت تأمین‌کنندگان **فعال** (کامنت سر
 *  همان فایل: چهار صدازنندهٔ دیگر هم همین شکل را می‌خواهند). */
export function useSupplierOptions(enabled: boolean) {
  return useQuery({
    queryKey: [REFS_ROOT_KEY, 'suppliers'],
    queryFn: () => apiFetch<{ success: true; data: SupplierOption[] }>('/api/suppliers'),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * فاکتورهای خرید **تأییدشده** — هر دو نوعِ «اشانتیون تأمین‌کننده» و «اشتباه فاکتور
 * خرید» فقط روی یک فاکتور CONFIRMED معنا دارند (resolve-supplier-freebie.ts و
 * resolve-invoice-error.ts هر دو خودشان این را اجبار می‌کنند و ۴۲۲/۴۰۹ می‌دهند).
 * فیلتر `status=CONFIRMED` همان خطا را پیش از ثبت جلوی کاربر می‌گیرد.
 */
export function useConfirmedPurchaseInvoices(enabled: boolean, supplierId?: string | null) {
  const sp = new URLSearchParams({ status: 'CONFIRMED', page: '1', limit: '100' })
  if (supplierId) sp.set('supplierId', supplierId)
  return useQuery({
    queryKey: [REFS_ROOT_KEY, 'confirmed-invoices', supplierId ?? ''],
    queryFn: () => apiFetch<PurchaseListResponse>(`/api/purchase-invoices?${sp.toString()}`),
    enabled,
    staleTime: 60 * 1000,
  })
}

/** یک فاکتور با اقلامش (هر قلم با `product.unitCode`) — برای انتخاب قلم و تبدیل واحد. */
export function usePurchaseInvoiceDetail(id: string | null) {
  return useQuery({
    queryKey: [REFS_ROOT_KEY, 'invoice', id ?? ''],
    queryFn: () => apiFetch<{ success: true; data: PurchaseInvoiceRow }>(`/api/purchase-invoices/${id}`),
    enabled: Boolean(id),
  })
}

/**
 * سند تولید — فقط برای یک چیز: `recipe.id`.
 *
 * 🔴 `resolveRecipeFix` خودش فرمول را از زنجیرهٔ `productionInputId → ProductionOrder
 * → recipe` پیدا می‌کند و اگر `payload.recipeId` با آن نخواند
 * `RecipeFixRecipeMismatchError` می‌دهد (۴۲۲). ولی هیچ‌کدام از دو مسیر کارت ۰۵ این
 * شناسه را برنمی‌گرداند — فقط `productionOrderId`. پس همان زنجیره را یک مرحله این‌جا
 * دنبال می‌کنیم تا فرم بتواند عدد درست را بفرستد، نه این‌که کاربر شناسه تایپ کند.
 */
export function useProductionOrder(id: string | null) {
  return useQuery({
    queryKey: [REFS_ROOT_KEY, 'production-order', id ?? ''],
    queryFn: () => apiFetch<{ success: true; data: ProductionOrderRow }>(`/api/production-orders/${id}`),
    enabled: Boolean(id),
  })
}

/** ورودی‌های امروزِ فرمول — فرم «فرمول نادقیق» جایگزینی **کامل** است (پ۵ ب)، پس باید
 *  با وضع موجود پیش‌پر شود وگرنه کاربر ناخواسته بقیهٔ ورودی‌ها را حذف می‌کند. */
export function useRecipeDetail(id: string | null) {
  return useQuery({
    queryKey: [REFS_ROOT_KEY, 'recipe', id ?? ''],
    queryFn: () => apiFetch<{ success: true; data: RecipeRow }>(`/api/recipes/${id}`),
    enabled: Boolean(id),
  })
}
