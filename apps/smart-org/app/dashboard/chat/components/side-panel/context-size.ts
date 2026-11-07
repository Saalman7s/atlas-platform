// side-panel/context-size.ts — SMO-M36/C
//
// توابع خالص برای نمایش اندازه‌ی context ی سشن (`row.contextTokens`).
// هم ردیف سایدبار «مدیرهای هوشمند» و هم کارت «محیط» ی پنل کناری از
// همین‌ها می‌خوانند. آستانه‌ها همان آستانه‌های هوک: ۱۵۰k هشدار، ۲۰۰k خطر.
import { toPersianDigits } from '../../../console/strings'

export const CONTEXT_WARN_TOKENS = 150_000
export const CONTEXT_DANGER_TOKENS = 200_000
export const CONTEXT_WINDOW_LABEL = '۱M'

export interface ContextSize {
  /** فشرده، مثل «۱۵۲k» */
  compact: string
  /** tooltip: «۱۵۲٬۳۴۵ توکن از ۱M» */
  full: string
  /** کلاس رنگ Metronic موجود */
  toneClass: string
}

/** نبودِ عدد (یا ۰/نامعتبر) ⇒ `null` — نمایش هیچ چیز، نه «۰». */
export function contextSize(tokens: number | undefined): ContextSize | null {
  if (typeof tokens !== 'number' || !Number.isFinite(tokens) || tokens <= 0) return null
  let compact: string
  if (tokens >= 1_000_000) {
    compact = `${toPersianDigits((tokens / 1_000_000).toFixed(1).replace('.', '٫'))}M`
  } else if (tokens >= 1_000) {
    compact = `${toPersianDigits(Math.round(tokens / 1_000))}k`
  } else {
    compact = toPersianDigits(Math.round(tokens))
  }
  const grouped = Math.round(tokens).toLocaleString('fa-IR')
  const toneClass =
    tokens >= CONTEXT_DANGER_TOKENS
      ? 'text-destructive'
      : tokens >= CONTEXT_WARN_TOKENS
        ? 'text-warning'
        : 'text-muted-foreground'
  return { compact, full: `${grouped} توکن از ${CONTEXT_WINDOW_LABEL}`, toneClass }
}
