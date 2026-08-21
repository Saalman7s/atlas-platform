import { normalizePersianText } from './normalize-persian'

/**
 * bigram‌های یک رشته را استخراج می‌کند.
 */
function bigrams(str: string): Set<string> {
  const set = new Set<string>()
  for (let i = 0; i < str.length - 1; i++) {
    set.add(str.slice(i, i + 2))
  }
  return set
}

/**
 * شباهت Jaccard بر اساس bigram — عدد بین ۰ تا ۱.
 * برای رشته‌های کمتر از ۲ کاراکتر، مقایسه‌ی عیناً برابر انجام می‌شود.
 */
export function bigramSimilarity(a: string, b: string): number {
  if (a === b) return 1
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0
  const setA = bigrams(a)
  const setB = bigrams(b)
  let intersection = 0
  for (const bg of setA) {
    if (setB.has(bg)) intersection++
  }
  return (2 * intersection) / (setA.size + setB.size)
}

/**
 * شباهت فازی دو رشتهٔ فارسی — ابتدا نرمال‌سازی، سپس bigram Jaccard.
 * مناسب برای تطابق نام برند و دسته‌بندی.
 */
export function fuzzySimilarity(a: string, b: string): number {
  const na = normalizePersianText(a.toLowerCase())
  const nb = normalizePersianText(b.toLowerCase())
  return bigramSimilarity(na, nb)
}

/**
 * بهترین تطابق را از فهرست کاندیداها برمی‌گرداند.
 * اگر هیچ کاندیدایی بالاتر از آستانه نداشت، null برمی‌گرداند.
 */
export function findBestMatch(
  query: string,
  candidates: string[],
  threshold = 0.6,
): { match: string; score: number } | null {
  let bestScore = -1
  let bestMatch = ''
  for (const candidate of candidates) {
    const score = fuzzySimilarity(query, candidate)
    if (score > bestScore) {
      bestScore = score
      bestMatch = candidate
    }
  }
  if (bestScore >= threshold) return { match: bestMatch, score: bestScore }
  return null
}
