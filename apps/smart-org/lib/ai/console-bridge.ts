// lib/ai/console-bridge.ts — card ۴۹'s own path. The server-side half of
// "گفتگو ⇄ سشن کنسول": decides whether a send needs a wake first, and
// turns `services/session-console`'s message+timeline verbs into the
// SAME SSE frame shape `app/api/chat/[id]/messages/route.ts` already
// streams for route 1/2/3 (`AiHubEvent` from `lib/ai/sse.ts` — imported,
// never duplicated, exactly card's own "همان قاب چت" rule). That route
// owns the DB writes (USER row, ASSISTANT placeholder, final update) —
// this module never touches `db` directly, only `services/session-console`
// via `lib/console/client.ts` (reads) and the write-verb helper every
// `api/console/actions/**` route already uses (`consoleWriteFetch`,
// imported from there, never copied, per the card's own instruction).
//
// Three pure functions below (`timelineLineToChatEvent`,
// `isTerminalSessionState`, `shouldWakeFirst`) are the testable core and
// are exercised with no DB/HTTP in `__checks__/console-bridge.check.ts`.
// Everything else here is glue that calls those three.
//
// کارت ۶۹ — حفره‌ی بسته‌شده: `resolveConsoleSendTarget`/`buildConsoleBridgeStream`
// قبلاً همیشه نمونه‌ی پیش‌فرض (۴۰۳۳) را می‌زدند (`getSessions()`/
// `consoleWriteFetch(path, …)` بی‌نمونه)، یعنی گفتگوی هر کاربر به سشن‌های
// نمونه‌ی سعید می‌رسید. اکنون هر دو یک `instance: ConsoleInstance` حل‌شده
// می‌گیرند (caller — شاخه‌ی کنسول `messages/route.ts` — همان نمونه‌ای که
// `assertInstanceInScope` تأییدش کرده) و هیچ فراخوانی بی‌نمونه‌ای در این
// فایل نمانده.
import type { ConsoleInstance, ConsoleSessionRow, ConsoleTimelineLine } from '@/lib/console/types'
import { getSessions, getTimeline } from '@/lib/console/client'
import { consoleWriteFetch } from '@/app/api/console/actions/_lib'
import { verifyUnlockToken, issueUnlockToken, type ConsoleVerbClass } from '@/lib/console/auth'
import { logConsoleAudit } from '@/lib/console/audit'
import type { AiHubEvent } from './sse'

// کارت ۴۰'s سنجیده عدد (۳۰۰۰ms، همان سطل خواندن) — `lib/console/sse.ts` هم
// همین عدد را دارد؛ اینجا کپی شده چون آن فایل مال کارت ۴۰ است و ویرایش
// نمی‌شود (card's own `copy:` instruction).
export const CONSOLE_BRIDGE_POLL_INTERVAL_MS = 3000
// کارت ۴۹'s خودِ سقف: این یک پیام تکی است، نه یک تب فراموش‌شده — ۱۰ دقیقه،
// نه یک ساعت ی `sse.ts`.
export const CONSOLE_BRIDGE_MAX_STREAM_MS = 10 * 60 * 1000
// چند شکست پیاپی upstream (۴۲۹ سطل خواندن، تایم‌اوت) پیش از بستن واقعی —
// همان استدلال `lib/console/sse.ts`'s `MAX_CONSECUTIVE_RETRIES`.
const MAX_CONSECUTIVE_POLL_FAILURES = 5

const TERMINAL_STATES = new Set(['idle', 'blocked', 'done', 'stopped', 'failed'])

/**
 * یک خط `timeline.jsonl` را به یک `AiHubEvent` تبدیل می‌کند — خالص، بی هیچ
 * I/O. خط‌هایی که `text` دارند `text_delta` می‌شوند؛ خط‌های فقط-state/detail
 * یک `tool_event` با نام `session_state` (کارت‌ها دید دیگری از این رویداد
 * ندارند، پس اسمش این‌جا ساخته می‌شود). خطی که هیچ‌کدام ندارد (نظری —
 * هیچ‌وقت در `timeline.jsonl` دیده نشد) چیزی برنمی‌گرداند تا جریان را با یک
 * فریم خالی خراب نکند.
 */
export function timelineLineToChatEvent(line: ConsoleTimelineLine): AiHubEvent | null {
  if (typeof line.text === 'string' && line.text.length > 0) {
    return { type: 'text_delta', text: line.text }
  }
  if (line.state || line.detail) {
    return { type: 'tool_event', name: 'session_state', data: { state: line.state, detail: line.detail } }
  }
  return null
}

/**
 * یک `state` ی سشن کنسول «پایان یک نوبت» است یا نه — خالص. `idle` به‌عمد
 * همراه `done`/`stopped`/`failed`/`blocked` است: برای یک پیام تکی، یک سشن
 * که به `idle` رسیده یعنی جواب داد و منتظر نوبت بعدی است — همان چیزی که
 * این استریم باید با `done` ببندد، نه چیزی که در DESIGN.md §۲ «زنده» نام
 * دارد ولی برای این یک نوبت یعنی تمام شد.
 */
export function isTerminalSessionState(state: string | undefined): boolean {
  return typeof state === 'string' && TERMINAL_STATES.has(state)
}

/**
 * آیا پیش از ارسال پیام باید اول سشن را بیدار کرد — خالص، دقیقاً همان دو
 * شرط `services/session-console/server.js`'s `handleWake`'s rule ۵ (هرگز
 * resume روی زنده) معکوس‌شده: `working` یا `pid` عددی ⇒ زنده ⇒ بیدارکردن
 * لازم نیست.
 */
export function shouldWakeFirst(row: Pick<ConsoleSessionRow, 'state' | 'pid'>): boolean {
  return !(row.state === 'working' || typeof row.pid === 'number')
}

function sseFrame(event: AiHubEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`)
}

export interface ConsoleSendAuditContext {
  actorUserId: string
  actorIp: string | null
  userAgent: string | null
}

export type ConsoleSendResolution =
  | { kind: 'requires_unlock'; verbClass: ConsoleVerbClass }
  | { kind: 'session_not_found' }
  | { kind: 'upstream_error'; message: string }
  | { kind: 'wake_failed'; status: number; body: Record<string, unknown> | null }
  // `messageUnlockToken` — NOT always `rawUnlockToken` verbatim; see the
  // 🔴 note below `resolveConsoleSendTarget`'s wake branch for why.
  | { kind: 'ready'; wokenFirst: boolean; messageUnlockToken: string }

/**
 * پیش از هر بایت SSE: یک `getSessions()` تازه می‌گیرد (قاعده‌ی «شاهد، نه
 * ادعا» — هرگز از ردیف قدیمی `ChatConversation`)، و بر اساس زنده بودن سشن
 * یکی از این دو مسیر را می‌رود — نه هر دو با هم (پایین را ببین برای چرا).
 * هیچ‌کدام از این مسیرها پیام کاربر را نمی‌فرستد — فقط تصمیم می‌گیرد که
 * فرستادن ممکن است یا نه، و با چه توکنی.
 */
export async function resolveConsoleSendTarget(params: {
  station: string
  short: string
  rawUnlockToken: string | null
  userId: string
  audit: ConsoleSendAuditContext
  /** کارت ۶۹ — نمونه‌ی حل‌شده‌ی همین گفتگو (`conversation.consoleInstance ??
   * defaultInstanceKey()`، گرفته‌شده و `assertInstanceInScope` شده در
   * caller). هیچ fan-out ی بی‌نمونه‌ای اینجا نیست — همیشه دقیقاً همین یک
   * نمونه. */
  instance: ConsoleInstance
}): Promise<ConsoleSendResolution> {
  let sessions: ConsoleSessionRow[]
  try {
    sessions = await getSessions(params.instance)
  } catch (error) {
    return { kind: 'upstream_error', message: error instanceof Error ? error.message : String(error) }
  }
  const target = sessions.find((s) => s.station === params.station && s.id === params.short)
  if (!target) return { kind: 'session_not_found' }

  if (!shouldWakeFirst(target)) {
    // سشن زنده است — فقط `message` لازم است، کلاس `write`، عیناً از کوکی.
    const writeUnlock = verifyUnlockToken(params.rawUnlockToken, params.userId, 'write')
    if (!writeUnlock) return { kind: 'requires_unlock', verbClass: 'write' }
    return { kind: 'ready', wokenFirst: false, messageUnlockToken: params.rawUnlockToken as string }
  }

  // سشن زنده نیست — کلاس `spawn` لازم است (کارت: «کوکی باید کلاس spawn هم
  // داشته باشد»). 🔴 یک کوکی `console_unlock` فقط یک کلاس را هم‌زمان حمل
  // می‌کند (`issueUnlockToken` یک توکن تک‌کلاسه می‌سازد، نه چند کلاسه) و
  // `services/session-console`'s own `handleMessage` دقیقاً کلاس `write`
  // می‌خواهد — یک توکن `spawn` را با `401` خام رد می‌کند (تطبیق دقیق کلاس،
  // بی هیچ سلسله‌مراتبی، در `lib/unlock-token.js`). پس توکن `spawn` را
  // عیناً فقط به `wake` می‌دهیم؛ برای `message` ی بعدی، یک توکن `write`ی
  // تازه با همین امضاکننده (`issueUnlockToken`، همان تابعی که مسیر
  // `/api/console/unlock` خودش برای هر unlock استفاده می‌کند) می‌سازیم —
  // نه دور زدنِ step-up، بلکه ترجمه‌ی یک step-up ی زنده و تأییدشده (کلاس
  // بالاتر، `spawn`) به توکن کلاس پایین‌تری که همان یک ارسال نیاز دارد؛ بی
  // این، «wake-first» با معماری تک‌کلاسه‌ی امروز هرگز به مرحله‌ی واقعی
  // فرستادن پیام نمی‌رسید.
  const spawnUnlock = verifyUnlockToken(params.rawUnlockToken, params.userId, 'spawn')
  if (!spawnUnlock) return { kind: 'requires_unlock', verbClass: 'spawn' }

  const { status, json } = await consoleWriteFetch(
    params.instance,
    `/sessions/${params.station}/${params.short}/wake`,
    params.rawUnlockToken as string,
    {},
  )
  const woken = status === 200 && json?.woken === true

  await logConsoleAudit({
    actorUserId: params.audit.actorUserId,
    actorIp: params.audit.actorIp,
    userAgent: params.audit.userAgent,
    station: params.station,
    sessionShortId: params.short,
    verb: 'WAKE',
    result: woken ? 'OK' : 'ERROR',
    argv: { upstreamStatus: status, ...(json ?? {}) },
  })

  if (!woken) return { kind: 'wake_failed', status, body: json }
  return { kind: 'ready', wokenFirst: true, messageUnlockToken: issueUnlockToken(params.userId, 'write') }
}

export interface ConsoleBridgeStreamParams {
  station: string
  short: string
  text: string
  /** کلاس `write` — `resolveConsoleSendTarget`'s own `messageUnlockToken`:
   * کوکی خام وقتی سشن از قبل زنده بود، یا یک توکن `write`ی تازه‌مینت‌شده
   * وقتی این ارسال یک `wake` ی موفق را پشت‌سر گذاشته (همان فایل، گام پیش،
   * توضیح کامل). هرگز خودش دوباره تأیید نمی‌شود — اینجا فقط عیناً forward
   * می‌شود، چون `resolveConsoleSendTarget` قبلاً تأییدش کرده. */
  messageUnlockToken: string
  abortSignal: AbortSignal
  audit: ConsoleSendAuditContext
  pollIntervalMs?: number
  /** کارت ۶۹ — همان نمونه‌ی `resolveConsoleSendTarget` این ارسال را روی آن
   * حل کرد؛ caller این را عیناً از آن نتیجه عبور می‌دهد، دوباره حل نمی‌شود. */
  instance: ConsoleInstance
}

/**
 * بدنه‌ی `ReadableStream` ی پاسخ — همان قابی که `lib/ai/sse.ts`'s
 * `parseSseEvents` می‌فهمد (کارت ۹ آن را import می‌کند، بی تغییر؛ این
 * جریان فقط باید همان بایت‌ها را تولید کند). ترتیب: اول offset ی لحظه‌ی
 * ارسال را می‌گیرد (`getTimeline(…, 0)`، فقط `nextOffset` را نگه می‌دارد،
 * `lines`ش را دور می‌ریزد — کارت: «نه صفر، وگرنه تاریخچه دوباره می‌آید»)،
 * بعد `POST message`، بعد poll ی ۳۰۰۰ms تا یک `state` پایانی.
 */
export function buildConsoleBridgeStream(params: ConsoleBridgeStreamParams): ReadableStream<Uint8Array> {
  const pollIntervalMs = params.pollIntervalMs ?? CONSOLE_BRIDGE_POLL_INTERVAL_MS

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false
      let timer: ReturnType<typeof setTimeout> | null = null

      const finish = (event: AiHubEvent) => {
        if (closed) return
        closed = true
        if (timer) clearTimeout(timer)
        try {
          controller.enqueue(sseFrame(event))
          controller.close()
        } catch {
          // client already gone — nothing left to notify
        }
      }

      const onAbort = () => {
        if (closed) return
        closed = true
        if (timer) clearTimeout(timer)
        try {
          controller.close()
        } catch {
          // already closed
        }
      }
      params.abortSignal.addEventListener('abort', onAbort, { once: true })

      if (params.abortSignal.aborted) {
        onAbort()
        return
      }

      let offset: number
      try {
        offset = (await getTimeline(params.instance, params.station, params.short, 0)).nextOffset
      } catch (error) {
        finish({ type: 'error', message: error instanceof Error ? error.message : String(error) })
        return
      }
      if (closed) return

      const { status, json } = await consoleWriteFetch(
        params.instance,
        `/sessions/${params.station}/${params.short}/message`,
        params.messageUnlockToken,
        { text: params.text },
      )
      const delivered = status === 200 && json?.delivered === true

      await logConsoleAudit({
        actorUserId: params.audit.actorUserId,
        actorIp: params.audit.actorIp,
        userAgent: params.audit.userAgent,
        station: params.station,
        sessionShortId: params.short,
        verb: 'MESSAGE',
        result: delivered ? 'OK' : 'ERROR',
        argv: { text: params.text, upstreamStatus: status, delivered, reason: json?.reason ?? null },
      })

      if (closed) return
      if (!delivered) {
        // کارت: «۴۲۹ بالادست ⇒ {type:error, code:console_rate_limited}» —
        // هر دو سطل کارت ۳۰ (`write_rate_limited` ۶/دقیقه، `message_daily_limit`
        // ۲۰/روز) به همین یک کد نگاشت می‌شوند؛ کارت کدشان را جدا نخواسته بود.
        const code = status === 429 ? 'console_rate_limited' : ((json?.error as string) ?? 'console_message_failed')
        finish({ type: 'error', message: (json?.error as string) ?? 'ارسال پیام به کنسول ناموفق بود', code })
        return
      }

      const startedAt = Date.now()
      let lastState: string | undefined
      let consecutiveFailures = 0

      const tick = async () => {
        if (closed) return
        if (Date.now() - startedAt > CONSOLE_BRIDGE_MAX_STREAM_MS) {
          try {
            controller.enqueue(
              sseFrame({
                type: 'tool_event',
                name: 'session_state',
                data: { state: lastState, detail: 'ده دقیقه گذشت؛ ناتمام' },
              }),
            )
          } catch {
            // client gone — finish() below still closes cleanly
          }
          finish({ type: 'done' })
          return
        }
        try {
          const { lines, nextOffset } = await getTimeline(params.instance, params.station, params.short, offset)
          if (closed) return
          offset = nextOffset
          consecutiveFailures = 0
          for (const line of lines) {
            if (line.state) lastState = line.state
            const event = timelineLineToChatEvent(line)
            if (event) {
              try {
                controller.enqueue(sseFrame(event))
              } catch {
                // client gone — let abort handler or next check end this
              }
            }
          }
          if (isTerminalSessionState(lastState)) {
            finish({ type: 'done' })
            return
          }
        } catch (error) {
          consecutiveFailures += 1
          if (consecutiveFailures >= MAX_CONSECUTIVE_POLL_FAILURES) {
            finish({ type: 'error', message: error instanceof Error ? error.message : String(error) })
            return
          }
        }
        if (!closed) timer = setTimeout(() => void tick(), pollIntervalMs)
      }

      void tick()
    },
    cancel() {
      // `abortSignal`'s own listener (above) already stops the poll loop —
      // the browser cancelling its OWN tee branch doesn't reach here when
      // this stream is tee()'d in the route (the persistence branch keeps
      // reading), same posture as `lib/console/sse.ts`.
    },
  })
}
