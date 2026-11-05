// کارت ۴۵ — تبدیلِ دو شکلِ واقعیِ داده به `RailItem`. خالص و کلاینت-ایمن،
// همان قاعده‌ی `grouping.ts`. هیچ `fetch` ای این‌جا نیست؛ فقط نگاشت.
import { classifySession } from '@/app/dashboard/console/components/session-classify'
import type { ConsoleSessionRow } from '@/app/dashboard/console/types'
import { isConsoleStationError } from '@/lib/console/types'
import type { ConversationSummary } from '@/app/dashboard/chat/types'
import type { RailItem } from './types'

export const UNTITLED_CONVERSATION = 'گفتگوی بی‌عنوان'

/**
 * `at` ی گفتگو = `updatedAt`. رشته‌ی ISO ی API با `Date.parse` به epoch ms
 * می‌رود — هیچ `toISOString()` ای در مسیرِ برعکس نیست (تله‌ی `AGENTS.md`:
 * آن تبدیل است که روز را جابه‌جا می‌کند، نه این یکی).
 */
export function conversationToRailItem(
  conversation: ConversationSummary,
  untitled: string = UNTITLED_CONVERSATION,
): RailItem {
  const parsed = Date.parse(conversation.updatedAt ?? '')
  return {
    kind: 'conversation',
    id: conversation.id,
    title: conversation.title?.trim() || untitled,
    at: Number.isFinite(parsed) ? parsed : 0,
    // گفتگو `cwd` ندارد ⇒ در گروه‌بندیِ «پوشه» زیر «بدون پوشه» می‌رود.
    folder: null,
    // `env` ی گفتگو = `ChatConversation.model` (ایستگاه یا مدل Ollama؛
    // ممکن است `null` ⇒ «نامشخص»).
    env: conversation.model ?? null,
    status: 'calm',
    finished: false,
  }
}

/** سشن‌های `done`/`stopped` — همان دو حالتی که فیلترِ «پایان‌یافته» می‌پوشاند. */
// SMO-M32/4 (سعید ۰۸/۱۴): `done` فقط یعنی نوبت تمام شده و سشن قابل ادامه است (مثلاً
// بعد از resume روی ایستگاه دیگر) ⇒ پنهانش نکن؛ سایدبار اصلی دکمه‌ی فیلتر ندارد.
const FINISHED_STATES = new Set(['stopped'])

export function sessionToRailItem(row: ConsoleSessionRow): RailItem {
  return {
    kind: 'session',
    id: row.id ?? row.sessionId ?? '',
    title: row.name?.trim() || row.sessionId || row.id || '—',
    // `startedAt` تنها زمانی است که ردیفِ `claude agents` دارد
    // (`lib/console/types.ts`). نبودش ⇒ ۰، که در مرتب‌سازیِ «تازه‌ترین»
    // آخر می‌افتد و در سطلِ «قدیمی‌تر» می‌نشیند؛ کرش نمی‌کند.
    at: typeof row.startedAt === 'number' && Number.isFinite(row.startedAt) ? row.startedAt : 0,
    folder: row.cwd ?? null,
    env: row.station,
    status: classifySession(row),
    finished: FINISHED_STATES.has(row.state ?? ''),
  }
}

/**
 * ردیف‌های خامِ `GET /api/console/sessions` ⇒ `RailItem[]`.
 * همان دو صافیِ `console-workspace.tsx`: فقط `kind === 'background'` با
 * `id` ی رشته‌ای، و ردیف‌های `{station, error}` (ایستگاهِ خراب) بیرون
 * می‌مانند — آن‌ها ردیفِ سشن نیستند و باید جدا نشان داده شوند.
 */
export function sessionRowsToRailItems(rows: ConsoleSessionRow[]): RailItem[] {
  return rows
    .filter((row) => !isConsoleStationError(row) && row.kind === 'background' && typeof row.id === 'string')
    .map(sessionToRailItem)
}
