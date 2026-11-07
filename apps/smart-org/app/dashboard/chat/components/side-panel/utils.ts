// side-panel/utils.ts — کارت ۵۳
//
// توابع خالص — بدون import از React یا کتابخانه‌های browser.
// مستقیماً قابل تست با `npx tsx`.
import type { ConsoleSessionRow, ConsoleTimelineLine } from '../../../../../lib/console/types'
import { sidePanelStrings } from './strings'

// ─── نوع سطر محیط ─────────────────────────────────────────────────────────

export interface EnvironmentRow {
  label: string
  /** مقدار خام — فرمت‌بندی در لایه‌ی UI. */
  value: string
  /** `true` ⇒ مسیر LTR باید نمایش داده شود (مثلاً `cwd`). */
  ltr?: boolean
}

/**
 * از یک `ConsoleSessionRow` ردیف‌های بخش «محیط» را می‌سازد.
 * - `cwd` نال/تعریف‌نشده ⇒ آن سطر نیست.
 * - شاخه‌ی git در داده نیست — هیچ‌جا نشانش نده (م‌۳).
 * - هیچ کلید `context`/`branch`/`کانتکست` نیست.
 * - «نوع» و «وضعیت» حذف شدند (SMO-M35/D): نوع بی‌ارزش است، وضعیت در سربرگ
 *   کارت badge دارد و تکراری است.
 * ردیف‌های باقی‌مانده: ایستگاه، پوشه، شروع.
 */
export function buildEnvironmentRows(row: ConsoleSessionRow): EnvironmentRow[] {
  const rows: EnvironmentRow[] = []

  rows.push({ label: sidePanelStrings.labelStation, value: row.station })

  if (row.cwd) {
    rows.push({ label: sidePanelStrings.labelCwd, value: row.cwd, ltr: true })
  }

  if (row.startedAt) {
    // مقدار خام عدد — component آن را به شمسی تبدیل می‌کند
    rows.push({ label: sidePanelStrings.labelStartedAt, value: String(row.startedAt) })
  }

  return rows
}

/**
 * جدیدترین بالا، حداکثر `max` خط در DOM.
 * ۶۰ خط ورودی با max=50 ⇒ ۵۰ خط برگشتی (جدیدترین اول).
 */
export function orderTimeline(lines: ConsoleTimelineLine[], max: number): ConsoleTimelineLine[] {
  const tail = lines.slice(-max)
  return [...tail].reverse()
}

// ─── کوتاه‌کردن متن تغییرات ──────────────────────────────────────────────────

export interface TruncatedText {
  /** متن کوتاه‌شده — برای نمایش. */
  short: string
  /** متن کامل اصلی — برای `title`/tooltip. */
  full: string
  /** آیا متن بریده شد؟ */
  truncated: boolean
}

/**
 * متن را روی مرز کلمه تا `max` نویسه کوتاه می‌کند.
 * - بریدن روی آخرین فاصله پیش از `max` اگر ممکن است (مرز کلمه).
 * - اگر کلمه‌ی اول خودش از `max` بلندتر بود، دقیقاً روی `max` می‌برد.
 * - متن خالی/کوتاه‌تر از max: بدون تغییر برمی‌گردد.
 */
export function truncateTimelineText(text: string, max = 50): TruncatedText {
  const full = text
  if (!text || text.length <= max) {
    return { short: text, full, truncated: false }
  }
  // آخرین فاصله در محدوده‌ی [0, max)
  const slice = text.slice(0, max)
  const lastSpace = slice.lastIndexOf(' ')
  const cutAt = lastSpace > 0 ? lastSpace : max
  const short = text.slice(0, cutAt) + '…'
  return { short, full, truncated: true }
}
