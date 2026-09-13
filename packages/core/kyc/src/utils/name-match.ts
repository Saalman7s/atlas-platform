import { normalizePersianText } from '@atlas/persian-text'

function compact(name: string): string {
  return normalizePersianText(name).replace(/[\s‌]+/g, '')
}

/** «نام‌خانوادگی نام» ← «نام نام‌خانوادگی» — فقط جای دو تکهٔ اول/بقیه را عوض می‌کند، بدون تغییر داخل هرکدام. */
function withFirstTokenMovedToEnd(name: string): string {
  const normalized = normalizePersianText(name)
  const spaceIndex = normalized.indexOf(' ')
  if (spaceIndex === -1) return normalized
  const firstToken = normalized.slice(0, spaceIndex)
  const rest = normalized.slice(spaceIndex + 1)
  return `${rest} ${firstToken}`
}

/**
 * مقایسهٔ برابری کامل (نه substring/fuzzy) بین دو نام کامل، بعد از نرمال‌سازی حروف عربی
 * و حذف فاصله/نیم‌فاصله. چون ترتیب نام/نام‌خانوادگی مهم نیست، `b` هم به شکل اصلی و هم با
 * جای اول/بقیه عوض‌شده مقایسه می‌شود (دقیقاً رفتار قبلی `personnel-name-match.ts` با دو
 * فیلد جدا، اینجا برای دو رشتهٔ کامل).
 */
export function personNameMatches(a: string, b: string): boolean {
  const compactA = compact(a)
  return compactA === compact(b) || compactA === compact(withFirstTokenMovedToEnd(b))
}

/** «خانوادگی / نام» فایل لیست کارکنان رسمی/قرارداد → `{ firstName, lastName }`؛ بدون `/` → `null`. */
export function splitCombinedName(combined: string): { firstName: string; lastName: string } | null {
  const slashIndex = combined.indexOf('/')
  if (slashIndex === -1) return null

  const lastName = normalizePersianText(combined.slice(0, slashIndex))
  const firstName = normalizePersianText(combined.slice(slashIndex + 1))
  if (!lastName || !firstName) return null

  return { firstName, lastName }
}
