// فاز ۲۷ کارت ۰۷ — بخشِ خالصِ `resolveCodingAncestor` (بدون کوئری)، از منطقِ
// وصل‌شدن به DB جدا، دقیقاً همان مرزی که کارت ۰۶ بین `path.ts` (خالص) و
// `load-chain.server.ts` (کوئری) کشیده — تا «کدام ردیفِ زنجیره اولین مقدار را
// دارد» بدون Postgres تست‌پذیر بماند.

export type ResolvedCodingAncestor<T> =
  | { ok: true; categoryId: string; path: string; value: T }
  | { ok: false; error: string }

export interface CodingAncestorLink<T> {
  id: string
  path: string
  value: T | null | undefined
}

/**
 * اولین حلقهٔ زنجیره (باید **نزدیک‌ترین-اول** باشد — همان ترتیب `loadAncestorChain`،
 * کارت ۰۶) که `value`اش null/undefined نیست. زنجیرهٔ خالی یا بی‌هیچ مقداری ⟹ خطای
 * فارسیِ دادهشده، نه throw.
 */
export function pickNearestCodingAncestor<T>(
  chain: CodingAncestorLink<T>[],
  notFoundError: string,
): ResolvedCodingAncestor<T> {
  for (const link of chain) {
    if (link.value !== null && link.value !== undefined) {
      return { ok: true, categoryId: link.id, path: link.path, value: link.value }
    }
  }
  return { ok: false, error: notFoundError }
}
