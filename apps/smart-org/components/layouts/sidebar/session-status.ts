// SMO-M36/D1 — نگاشت خالص سشن ⇒ آیکون حالت، آرشیو، و مرتب‌سازی ستون
// «مدیرهای هوشمند». هیچ import ی از React/DOM ندارد تا جدا آزمون‌پذیر باشد.
import { classifySession } from '@/app/dashboard/console/components/session-classify'
import type { ConsoleSessionRow } from '@/app/dashboard/console/types'
import type { SidebarSort } from './sidebar-prefs-store'

/**
 * یک آیکون، مثل فهرست تسک نوار کناری Claude:
 * - `question` ⇒ منتظر پاسخ (blocked یا AskUserQuestion باز — همان `classifySession`)
 * - `working`  ⇒ در حال کار (چرخش/پالس تسک in_progress)
 * - `done`     ⇒ تکمیل/stop/تحویل‌داده (تیک در دایره، خاکستری)
 * - `failed`   ⇒ failed یا سقف/حافظه — افزوده بر کارت: بی آن، سشنی که
 *                کارش شکسته با سشن idle یکی دیده می‌شد.
 * - `idle`     ⇒ بیکار (دایره‌ی خالی، مثل تسک pending)
 */
export type SessionStatusIcon = 'question' | 'working' | 'done' | 'failed' | 'idle'

/** SMO-M36/E1 — `busy` ی کنسول (state.json تازه با inFlight/children)؛
 * stopped/failed هرگز (کنسول هم نمی‌دهد، این‌جا دوباره بسته شده). */
export function isBusy(row: ConsoleSessionRow): boolean {
  return row.busy === true && row.state !== 'stopped' && row.state !== 'failed'
}

export function sessionStatusIcon(row: ConsoleSessionRow, handedOff = false): SessionStatusIcon {
  const cls = classifySession(row)
  if (cls === 'question') return 'question'
  if (cls === 'active') return 'working'
  // SMO-M36/E1: خودش done/idle ولی زیرعامل/دستیار/monitor اش کار می‌کند
  if (isBusy(row)) return 'working'
  if (row.state === 'done' || row.state === 'stopped' || handedOff) return 'done'
  if (cls === 'disconnected') return 'failed'
  return 'idle'
}

/** کلید یکتای ردیف — همان triple-key ی URL چت (`instance:station:short`). */
export function sessionRowKey(row: ConsoleSessionRow): string {
  return `${row.instance ?? ''}:${row.station}:${row.id ?? ''}`
}

/** همان `chainNamePattern` ی `services/session-console/config.js` —
 * زنجیره‌ها را سرویس از نام سشن می‌سازد (`lib/chains.js`)، پس «جانشین دارد»
 * از همین فهرست sessions بی درخواست تازه و بی فیلد تازه درمی‌آید. */
const CHAIN_NAME_RE = /\(([A-Za-z][A-Za-z0-9]*)-M(\d+)\)\s*$/

/**
 * کلید ردیف‌هایی که جانشین دارند: عضوی از همان زنجیره (همان نمونه‌ی کنسول،
 * همان کد) با `-M<n>` بزرگ‌تر در فهرست هست — همان قاعده‌ی `buildChains`
 * (بزرگ‌ترین n خودِ زنجیره است).
 */
export function handedOffKeys(rows: ConsoleSessionRow[]): Set<string> {
  const newest = new Map<string, number>()
  const parsed: Array<{ key: string; chain: string; n: number }> = []
  for (const row of rows) {
    const match = CHAIN_NAME_RE.exec(row.name ?? '')
    if (!match) continue
    const chain = `${row.instance ?? ''}:${match[1].toUpperCase()}`
    const n = Number(match[2])
    parsed.push({ key: sessionRowKey(row), chain, n })
    if (n > (newest.get(chain) ?? -1)) newest.set(chain, n)
  }
  const out = new Set<string>()
  for (const p of parsed) if (p.n < (newest.get(p.chain) ?? p.n)) out.add(p.key)
  return out
}

/** SMO-M36/E1 (سعید ۰۸/۱۸): done/idle ی بی‌کار که این‌قدر فعالیت نداشته ⇒ آرشیو. */
export const ARCHIVE_INACTIVE_MS = 5 * 24 * 60 * 60 * 1000

/** آخرین فعالیت = `updatedAt` ی state.json (کنسول)؛ کنسول قدیمی ⇒ `startedAt`. */
export function lastActivityOf(row: ConsoleSessionRow): number {
  return row.lastActivityAt ?? row.startedAt ?? 0
}

/** آرشیو = stop شده، یا تحویل‌داده (جانشین دارد)، یا (E1) done/idle ی بی
 * `busy` که `lastActivityAt` آن قدیمی‌تر از ۵ روز است. بی `lastActivityAt`
 * (کنسول قدیمی) قاعده‌ی ۵روزه اعمال نمی‌شود — `startedAt` زمان ساخت است،
 * نه فعالیت، و سشن زنده‌ی قدیمی را اشتباه آرشیو می‌کرد. چیزی پاک نمی‌شود. */
export function isArchivedSession(row: ConsoleSessionRow, handedOff: boolean, now: number = Date.now()): boolean {
  if (handedOff || row.state === 'stopped') return true
  if (isBusy(row)) return false
  if (row.state !== 'done' && row.state !== 'idle') return false
  return typeof row.lastActivityAt === 'number' && now - row.lastActivityAt > ARCHIVE_INACTIVE_MS
}

/** حالت‌هایی که `wake` ی کنسول می‌پذیرد (`config.wakeableStates`). */
const WAKEABLE_STATES = new Set(['stopped', 'done', 'blocked', 'failed'])

/** E1 «ادامه از آرشیو»: فقط ردیف بی پروسه و بی کار در حال اجرا، با حالت
 * بیدارشدنی — همان شرط‌های قاعده‌ی ۵ و ۶ ی `handleWake`، تا دکمه‌ای که
 * سرور رد می‌کند نشان داده نشود. */
export function canResumeFromArchive(row: ConsoleSessionRow): boolean {
  if (!row.id || row.kind === 'interactive') return false
  if (typeof row.pid === 'number' || row.state === 'working' || isBusy(row)) return false
  return WAKEABLE_STATES.has(row.state ?? '')
}

const ACTIVITY_RANK: Record<SessionStatusIcon, number> = {
  question: 0,
  working: 1,
  failed: 2,
  idle: 3,
  done: 4,
}

function displayName(row: ConsoleSessionRow): string {
  return row.name ?? row.sessionId ?? row.id ?? ''
}

/**
 * - `activity` (پیش‌فرض): منتظر پاسخ و در حال کار بالا، بعد تازه‌ترین
 *   «آخرین فعالیت» (`lastActivityAt`، E1؛ نبودش ⇒ `startedAt`).
 * - `created`: تازه‌ترین `startedAt`.
 * - `name`: الفبایی (`fa`)، با کد سشن.
 */
export function sortSessions(
  rows: ConsoleSessionRow[],
  sort: SidebarSort,
  handedOff: Set<string>,
): ConsoleSessionRow[] {
  const byCreated = (a: ConsoleSessionRow, b: ConsoleSessionRow) => (b.startedAt ?? 0) - (a.startedAt ?? 0)
  const copy = [...rows]
  if (sort === 'name') {
    return copy.sort((a, b) => displayName(a).localeCompare(displayName(b), 'fa') || byCreated(a, b))
  }
  if (sort === 'created') return copy.sort(byCreated)
  return copy.sort((a, b) => {
    const ra = ACTIVITY_RANK[sessionStatusIcon(a, handedOff.has(sessionRowKey(a)))]
    const rb = ACTIVITY_RANK[sessionStatusIcon(b, handedOff.has(sessionRowKey(b)))]
    return ra - rb || lastActivityOf(b) - lastActivityOf(a) || byCreated(a, b)
  })
}
