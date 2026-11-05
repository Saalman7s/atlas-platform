// Persian UI strings for /dashboard/console (card ۲۸). Pattern: one static
// table per page, same as `../chat/strings.ts`.
import { toJalaliDateTime } from '@atlas/persian-date'

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

/** Digits on badges/counters/timestamps — same mapping every other page
 * in this app uses (`../chat/strings.ts`, `../users/_strings.ts`). */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)])
}

/**
 * "چند دقیقه پیش" — the card's literal requirement, built on
 * `@atlas/persian-date` (that package ships jalali formatting, not a
 * relative-time helper, so the diff math lives here and the full-date
 * FALLBACK for anything older than a day reuses `toJalaliDateTime`, never
 * a second date formatter).
 */
export function relativeTimeFa(epochMs: number | undefined | null): string {
  if (!epochMs || !Number.isFinite(epochMs)) return '—'
  const diffMs = Date.now() - epochMs
  if (diffMs < 0) return 'همین الان'
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return 'همین الان'
  if (minutes < 60) return `${toPersianDigits(minutes)} دقیقه پیش`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${toPersianDigits(hours)} ساعت پیش`
  return toJalaliDateTime(new Date(epochMs))
}

export const consoleStrings = {
  pageTitle: 'کنسول سشن‌ها',
  pageDescription: 'فهرست سشن‌های پس‌زمینه روی سه ایستگاه، وضعیت زنده و N پیام آخر گفتگو — فقط‌خواندن.',
  listTitle: 'سشن‌ها',
  loadingSessions: 'در حال بار‌گیری سشن‌ها…',
  emptySessions: 'سشنی پیدا نشد.',
  station: 'ایستگاه',
  cwd: 'مسیر',
  blockedBadge: 'منتظر پاسخ',
  blockedHint: 'جواب را در کارت پرسش پایین گفتگو بدهید.',
  // SMO-M31/9c: `blockedBadge`/`blockedHint` above are for an ACTUAL open
  // `AskUserQuestion` only. A `blocked` session with no open question (no
  // live process, just waiting for the next ordinary chat message) gets
  // this text instead — never "answer the question card", since there is
  // no question card to answer.
  waitingForMessage: 'منتظر پیام شما',
  stationErrorPrefix: 'ایستگاه',
  stationErrorSuffix: 'در دسترس نیست',
  selectAny: 'یک سشن را از فهرست انتخاب کنید.',
  backToList: 'بازگشت به فهرست',
  liveTimeline: 'خروجی زنده',
  timelineEmpty: 'هنوز خطی ثبت نشده.',
  timelineConnecting: 'در حال اتصال…',
  timelineDisconnected: 'قطع شد — تلاش دوباره…',
  timelineClosedDone: 'سشن تمام شد؛ استریم بسته شد.',
  timelineClosedStopped: 'سشن متوقف شد؛ استریم بسته شد.',
  transcriptButton: (n: number) => `${toPersianDigits(n)} پیام آخر گفتگو`,
  transcriptTitle: 'آخرین پیام‌های گفتگو',
  transcriptEmpty: 'پیامی پیدا نشد.',
  transcriptLoading: 'در حال بار‌گیری…',
  close: 'بستن',
  notConfigured: 'کنسول تنظیم نشده است.',
  unavailable: 'کنسول در دسترس نیست.',
  genericError: 'خطای غیرمنتظره.',
  // کارت ۴۰ (یافته‌ی verify ی ۲۸): خطای گذرای فهرست ⇒ داده‌ی قبلی بماند +
  // این نشان، نه صفحه‌ی خطای کامل — آن فقط وقتی داده‌ای نداریم.
  listDisconnected: 'قطع شد — تلاش دوباره…',
  enrollTitle: 'این دستگاه هنوز برای کنسول ثبت نشده',
  enrollBody: 'برای دیدن فهرست سشن‌ها، این دستگاه یک‌بار باید با کد پیامکی تأیید شود.',
  enrollButton: 'تأیید این دستگاه',
  retry: 'تلاش دوباره',
  // کارت ۴۶: صفحه‌ی /dashboard/console حالا redirect می‌کند
  redirecting: 'در حال انتقال…',
  userRow: 'کاربر',
  // Card A (wiring) — action toolbar in session-detail
  actionSendMessage: 'ارسال پیام',
  actionStop: 'توقف',
  actionSuccessor: 'جانشین',
  stateLabels: {
    working: 'در حال کار',
    idle: 'بی‌کار',
    blocked: 'منتظر پاسخ',
    done: 'تمام‌شده',
    stopped: 'متوقف‌شده',
    failed: 'ناموفق',
  } as Record<string, string>,
  /** Short tooltip / legend texts for each session-classify class. */
  classLegend: {
    question:     'منتظر پاسخ انسانی — سشن فعال است',
    disconnected: 'قطع‌شده یا ناموفق — فرآیندی در حال اجرا نیست',
    active:       'در حال کار',
    calm:         'بی‌کار یا تمام‌شده',
  },
}

export function stateLabelFa(state: string | undefined): string {
  if (!state) return '—'
  return consoleStrings.stateLabels[state] ?? state
}
