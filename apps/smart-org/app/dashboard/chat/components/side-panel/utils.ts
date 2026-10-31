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
 */
export function buildEnvironmentRows(row: ConsoleSessionRow): EnvironmentRow[] {
  const rows: EnvironmentRow[] = []

  rows.push({ label: sidePanelStrings.labelStation, value: row.station })

  if (row.cwd) {
    rows.push({ label: sidePanelStrings.labelCwd, value: row.cwd, ltr: true })
  }

  if (row.kind) {
    const kindLabel =
      row.kind === 'interactive'
        ? sidePanelStrings.kindInteractive
        : row.kind === 'background'
          ? sidePanelStrings.kindBackground
          : row.kind
    rows.push({ label: sidePanelStrings.labelKind, value: kindLabel })
  }

  if (row.state) {
    // مقدار خام — component لایه‌ی فرمت می‌کند (stateLabelFa)
    rows.push({ label: sidePanelStrings.labelState, value: row.state })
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
