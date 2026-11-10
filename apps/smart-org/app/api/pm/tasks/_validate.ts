// اعتبارسنجی ورودی ی مسیرهای `/api/pm/tasks/**` — یک جا، چون `route.ts` ی فهرست و
// `[name]/route.ts` هر دو همین سه را لازم دارند و دو کپی دیر یا زود واگرا می‌شود.
//
// در فایل جدا (نه داخل `route.ts`) است چون Next از ماژول یک route تنها
// handler ها و config را می‌پذیرد و هر export دیگری خطای تایپ ی مسیر می‌شود.

/** فقط `YYYY-MM-DD` پذیرفته می‌شود — همان چیزی که `JalaliDatePicker` می‌دهد. */
export function isoDate(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const d = new Date(`${s}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : s
}

/** رشته‌ی اختیاری ی کوتاه‌شده؛ خالی ⇒ `null` تا فرپی فیلد را پاک کند. */
export function text(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (s.length === 0) return null
  return s.slice(0, max)
}

/** ساعت برآورد — `'invalid'` یعنی ورودی بد، نه صفر. */
export function hours(v: unknown): number | null | 'invalid' {
  if (v === undefined || v === null || v === '') return null
  const n = typeof v === 'number' ? v : Number(String(v))
  if (!Number.isFinite(n) || n < 0 || n > 1000) return 'invalid'
  return Math.round(n * 100) / 100
}
