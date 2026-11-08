// Persian strings for card ۳۰'s write-verb dialogs — pattern:
// `../strings.ts` (one static table per feature area).
// m8 (SMO-M37): `moveDialogStrings` added.
import { stateLabelFa, toPersianDigits } from '../strings'

export const consoleActionStrings = {
  // message
  messageTitle: 'ارسال پیام',
  messageDescription: 'متن عیناً به سشن مقصد فرستاده می‌شود (الگوی قاصد).',
  messagePlaceholder: 'متن پیام…',
  send: 'ارسال',
  sending: 'در حال ارسال…',
  messageDelivered: 'پیام رسید — سشن مقصد آن را پردازش کرد.',
  messageNotDelivered: 'پیام فرستاده شد ولی شاهدی بر رسیدن آن تا ۱۵ ثانیه پیدا نشد.',

  // stop
  stopTitle: 'توقف سشن',
  stopConfirm: (name: string, state: string) => `سشن «${name}» (وضعیت: ${state}) برای همیشه متوقف می‌شود و برنمی‌گردد.`,
  stopWorkingWarning: 'این سشن هم‌اکنون در حال کار است. توقف آن کار جاری را نیمه‌تمام می‌گذارد.',
  confirmWorkingLabel: 'می‌دانم در حال کار است',
  stopButton: 'توقف',
  stopping: 'در حال توقف…',
  stopped: 'سشن متوقف شد.',

  // successor
  successorTitle: 'جانشین در زنجیره‌ی موجود',
  successorDescription: 'جانشین از خودِ سلف مشتق می‌شود؛ زنجیره‌ی تازه از این‌جا ساخته نمی‌شود.',
  codePlaceholder: 'کد زنجیره (مثلاً SMO)',
  promptPlaceholder: 'پرامپت اول (متن کاربر)…',
  create: 'ساخت جانشین',
  creating: 'در حال ساخت…',
  successorSpawned: (name: string) => `جانشین ساخته شد: «${name}»`,
  successorQueued: 'درخواست ثبت شد و منتظر تایید کارشناس فنی/اپراتور است.',
  successorNoChain: 'زنجیره‌ای با این کد وجود ندارد.',

  // wake — card ۴۸
  actionWake: 'بیدار کردن',
  wakeTitle: 'بیدار کردن سشن',
  wakeDescription: 'سشن با همان شناسه و همان تاریخچه برمی‌گردد؛ نسخه‌ی تازه ساخته نمی‌شود.',
  wakeConfirm: (name: string, station: string, state: string, cwd: string) =>
    `سشن «${name}» — ایستگاه: ${station} — وضعیت: ${state} — مسیر: ${cwd}`,
  confirmNoProcessLabel: 'می‌دانم پروسه‌ای ندارد و منتظر پاسخ من بود',
  wakeButton: 'بیدار کن',
  waking: 'در حال بیدار کردن…',
  woken: 'سشن بیدار شد.',
  wokenNoEvidence: 'فرمان اجرا شد ولی تا ۲۰ ثانیه نشانه‌ای از بالاآمدن دیده نشد.',

  // shared
  cancel: 'انصراف',
  genericError: 'خطایی رخ داد.',
}

/**
 * Card ۴۸'s upstream→Persian translation table (card ۴۷'s codes). Mirrors
 * `../chat/strings.ts`'s `chatErrorMessage` split: the route
 * (`api/console/actions/wake/route.ts`) forwards raw structured fields
 * (numbers, state, reset time) rather than pre-formatted Persian text, and
 * this function does the one-time formatting — so a number only ever gets
 * converted to Persian digits here, never twice, and never silently as a
 * raw Latin numeral on screen.
 *
 * `needs_confirmation` IS handled here too (a sentence for anyone reading
 * the raw API response, e.g. `curl`) even though the panel's own
 * `hooks.ts` never reaches this branch for it — it intercepts that code
 * first and throws `ConsoleWakeNeedsConfirmationError` so the dialog shows
 * the checkbox instead of this sentence.
 */
export function wakeErrorMessage(
  code: string,
  extra?: { state?: string | null; availableMb?: number | null; requiredMb?: number | null; resetTime24h?: string | null; error?: string | null },
): string {
  switch (code) {
    case 'session_running':
      return 'این سشن همین حالا در حال اجراست؛ بیدارکردنش یک نسخه‌ی دوم می‌سازد. اگر پاسخ نمی‌دهد، اول ببندش.'
    case 'needs_confirmation':
      return 'این سشن پروسه‌ای ندارد و منتظر پاسخ بود؛ برای ادامه تیک «می‌دانم پروسه‌ای ندارد» را بزنید.'
    case 'not_wakeable':
      return `وضعیت این سشن «${stateLabelFa(extra?.state ?? undefined)}» است و بیدارکردنی نیست.`
    case 'missing_respawn_flags':
      return 'پرچم‌های راه‌اندازی این سشن ثبت نشده‌اند؛ از ترمینال باید ادامه داده شود.'
    case 'insufficient_memory': {
      const available = extra?.availableMb != null ? toPersianDigits(extra.availableMb) : '—'
      const required = extra?.requiredMb != null ? toPersianDigits(extra.requiredMb) : '—'
      return `حافظه‌ی آزاد سرور کافی نیست (${available} مگابایت آزاد، ${required} مگابایت لازم). یکی از سشن‌های دیگر را ببندید و دوباره تلاش کنید.`
    }
    case 'station_quota_exhausted': {
      const reset = extra?.resetTime24h
      const clause = reset ? `تا ساعت ${toPersianDigits(reset)} دوباره باز می‌شود.` : 'تمام شده است.'
      return `سهمیه‌ی این ایستگاه ${clause}`
    }
    case 'session_not_found':
      return 'این سشن دیگر پیدا نشد؛ شاید فهرست تازه نشده.'
    case 'wake_rate_limited':
      return 'سقف بیدارکردن پر شد؛ کمی بعد دوباره تلاش کنید.'
    default:
      return extra?.error ?? 'خطای کنسول رخ داد.'
  }
}

// ─── SMO-M37 m8: انتقال به ایستگاه ──────────────────────────────────────────

/**
 * Busy-reason codes from the console (`Decision 3` in STATION_MOVE_PACK.md).
 * The panel receives `reason` as a raw string from the route; this table
 * converts it to Persian. Unknown codes fall back to the raw value.
 */
function busyReasonFa(reason: string): string {
  switch (reason) {
    case 'working':
      return 'سشن هم‌اکنون در حال کار است.'
    case 'question_blocked':
    case 'question blocked':
      return 'سشن منتظر پاسخ کاربر است.'
    case 'subagents_running':
      return 'زیرعامل‌های فعال هنوز در حال اجرا هستند.'
    case 'session_busy':
      return 'سشن در حال حاضر مشغول است.'
    default:
      return reason || 'سشن در حال حاضر مشغول است.'
  }
}

export const moveDialogStrings = {
  // button label (also used in session-actions.tsx)
  actionMove: 'انتقال به ایستگاه …',

  moveTitle: 'انتقال به ایستگاه',
  moveDescription: (name: string) => `سشن «${name}» به ایستگاه دیگری منتقل می‌شود.`,
  loading: 'در حال بارگذاری ایستگاه‌ها…',
  noTargets: 'امروز ایستگاه دیگری برای شما تعریف نشده',
  allStationsLabel: 'همه‌ی ایستگاه‌ها',
  limitedBadge: 'سقف خورده',

  waitForIdleLabel: 'صبر کن تا بیکار شود، بعد منتقل کن',
  busyReason: (reason: string) => busyReasonFa(reason),

  moveButton: 'انتقال',
  moving: 'در حال انتقال…',
  movedTo: (label: string) => `منتقل شد به ${label}`,
  idleHint: '— یک پیام «ادامه بده» بفرستید.',
  queued: 'در صف انتقال',

  cancel: 'انصراف',
  genericError: 'خطایی رخ داد.',
}
