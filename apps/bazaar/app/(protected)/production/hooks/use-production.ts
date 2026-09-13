// Source: apps/bazaar/app/(protected)/purchases/hooks/use-purchases.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type {
  ProductCompositionRow,
  ProductionListResponse,
  ProductionOrderRow,
  ProductionPayload,
  RecipePayload,
  RecipeRow,
} from '../types'

const ROOT_KEY = 'bazaar-production-orders'
const RECIPE_KEY = 'bazaar-recipes'

function useInvalidateProduction() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: [ROOT_KEY] })
    // تأیید سند تولید موجودی **دو طرف** را تکان می‌دهد (ورودی‌ها کم، خروجی زیاد) و
    // `Product.currentUnitCost` خروجی را هم عوض می‌کند — اگر این‌ها باطل نشوند، کاردکس و
    // قیمت پیشنهادی تا رفرش دستی عدد قدیمی نشان می‌دهند.
    qc.invalidateQueries({ queryKey: ['bazaar-inventory'] })
    qc.invalidateQueries({ queryKey: ['bazaar-products'] })
    qc.invalidateQueries({ queryKey: ['bazaar-expenses'] })
  }
}

/**
 * هشدارهای سرور را نشان می‌دهد — کمبود ورودی، ورودی بدون بها، انحراف خروجی.
 *
 * ⚠️ این‌ها **خطا نیستند** و جلوی ثبت را نگرفته‌اند (تصمیم سعید: بلاک نکن، ثبت کن).
 * پس با `toast.warning` می‌آیند نه `toast.error`، و مدتشان بلندتر است تا خوانده شوند.
 */
function showWarnings(warnings?: string[]) {
  for (const w of warnings ?? []) toast.warning(w, { duration: 10_000 })
}

export interface ProductionListParams {
  page: number
  limit: number
  q: string
  status: string | null
  /** فقط سندهایی که کمبود ورودی داشتند — دادهٔ خام دفتر مغایرت فاز ۱۹ */
  shortageOnly: boolean
}

export function useProductionList(params: ProductionListParams) {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.q.trim()) search.set('q', params.q.trim())
  if (params.status) search.set('status', params.status)
  if (params.shortageOnly) search.set('shortage', '1')

  return useQuery({
    queryKey: [ROOT_KEY, 'list', params],
    queryFn: () => apiFetch<ProductionListResponse>(`/api/production-orders?${search.toString()}`),
    placeholderData: (prev) => prev,
  })
}

export function useProductionOrder(id: string | null) {
  return useQuery({
    queryKey: [ROOT_KEY, 'one', id],
    queryFn: () =>
      apiFetch<{ success: true; data: ProductionOrderRow }>(`/api/production-orders/${id}`),
    enabled: Boolean(id),
  })
}

export function useCreateProduction() {
  const invalidate = useInvalidateProduction()
  return useMutation({
    mutationFn: (data: ProductionPayload) =>
      apiFetch<{ success: true; data: ProductionOrderRow; warnings?: string[] }>(
        '/api/production-orders',
        jsonBody('POST', data),
      ),
    onSuccess: (res) => {
      invalidate()
      toast.success('سند تولید ثبت شد')
      showWarnings(res.warnings)
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateProduction() {
  const invalidate = useInvalidateProduction()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<ProductionPayload> & { id: string }) =>
      apiFetch<{ success: true; data: ProductionOrderRow; warnings?: string[] }>(
        `/api/production-orders/${id}`,
        jsonBody('PATCH', data),
      ),
    onSuccess: (res) => {
      invalidate()
      toast.success('سند تولید به‌روزرسانی شد')
      showWarnings(res.warnings)
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useConfirmProduction() {
  const invalidate = useInvalidateProduction()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true; data: ProductionOrderRow; warnings?: string[] }>(
        `/api/production-orders/${id}/confirm`,
        { method: 'POST' },
      ),
    onSuccess: (res) => {
      invalidate()
      toast.success('سند تولید تأیید شد — ورودی‌ها از انبار کم و خروجی وارد شد')
      showWarnings(res.warnings)
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteProduction() {
  const invalidate = useInvalidateProduction()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/production-orders/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidate()
      toast.success('سند تولید پیش‌نویس حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

// ─── ترکیب محصول (بازطراحی ۱۴۰۵/۰۶/۱۹ — قبلاً «فرمول») ───────────────────────

const COMPOSITION_KEY = 'bazaar-product-composition'

/** فهرست محصولات قابل‌تولید + وضعیت ترکیب هرکدام — صفحهٔ «ترکیب محصولات» */
export function useProductComposition(q: string) {
  const search = new URLSearchParams()
  if (q.trim()) search.set('q', q.trim())
  return useQuery({
    queryKey: [COMPOSITION_KEY, 'list', q],
    queryFn: () =>
      apiFetch<{ success: true; data: { items: ProductCompositionRow[] } }>(
        `/api/products/composition?${search.toString()}`,
      ),
    placeholderData: (prev) => prev,
  })
}

/** ترکیب یک محصول خاص — فرم تولید برای اعمال خودکار روی ورودی‌ها صدا می‌زند */
export function useRecipeByProduct(outputProductId: string | null) {
  return useQuery({
    queryKey: [RECIPE_KEY, 'by-product', outputProductId],
    queryFn: () =>
      apiFetch<{ success: true; data: { items: RecipeRow[] } }>(
        `/api/recipes?outputProductId=${outputProductId}`,
      ),
    enabled: Boolean(outputProductId),
    select: (res) => res.data.items[0] ?? null,
  })
}

function useInvalidateRecipes() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: [RECIPE_KEY] })
    qc.invalidateQueries({ queryKey: [COMPOSITION_KEY] })
  }
}

export function useCreateRecipe() {
  const invalidate = useInvalidateRecipes()
  return useMutation({
    mutationFn: (data: RecipePayload) =>
      apiFetch<{ success: true; data: RecipeRow }>('/api/recipes', jsonBody('POST', data)),
    onSuccess: () => {
      invalidate()
      toast.success('ترکیب ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateRecipe() {
  const invalidate = useInvalidateRecipes()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<RecipePayload> & { id: string }) =>
      apiFetch<{ success: true; data: RecipeRow }>(`/api/recipes/${id}`, jsonBody('PATCH', data)),
    onSuccess: () => {
      invalidate()
      toast.success('ترکیب به‌روزرسانی شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteRecipe() {
  const invalidate = useInvalidateRecipes()
  return useMutation({
    mutationFn: (id: string) => apiFetch<{ success: true }>(`/api/recipes/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidate()
      toast.success('ترکیب حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
