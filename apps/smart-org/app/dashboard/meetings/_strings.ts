// Every Persian string and number format of the meetings UI — same
// convention as `app/dashboard/projects/_strings.ts` and
// `app/dashboard/users/_strings.ts` (strings live next to the page, not in
// `i18n/**`; `i18n/**` is only for what `@atlas/ui` itself renders).
import { toJalaliDateTime } from '@atlas/persian-date'
import type {
  MeetingAudioSourceValue,
  MeetingKindValue,
  MeetingStatusValue,
} from './_types'

export const MEETING_KIND_LABELS: Record<MeetingKindValue, string> = {
  MEETING: 'جلسه',
  CLASS_TEACH: 'کلاس — درس می‌دهم',
  CLASS_LEARN: 'کلاس — درس می‌گیرم',
}

/** Short form for the list badge, where the long label wraps awkwardly. */
export const MEETING_KIND_SHORT_LABELS: Record<MeetingKindValue, string> = {
  MEETING: 'جلسه',
  CLASS_TEACH: 'کلاس (می‌دهم)',
  CLASS_LEARN: 'کلاس (می‌گیرم)',
}

export const MEETING_KIND_OPTIONS: MeetingKindValue[] = ['MEETING', 'CLASS_TEACH', 'CLASS_LEARN']

/** §۲.۳ — «واژگان» و جزوه فقط در حالت کلاس معنا دارند. */
export function isClassKind(kind: MeetingKindValue): boolean {
  return kind === 'CLASS_TEACH' || kind === 'CLASS_LEARN'
}

export const MEETING_STATUS_LABELS: Record<MeetingStatusValue, string> = {
  LIVE: 'در حال ضبط',
  UPLOADED: 'صوت ثبت شد',
  TRANSCRIBING: 'رونویسی پاس دوم',
  EXTRACTING: 'استخراج',
  REVIEW: 'منتظر بازبینی',
  APPROVED: 'تأیید‌شده',
  FAILED: 'ناموفق',
}

export const MEETING_STATUS_OPTIONS: MeetingStatusValue[] = [
  'LIVE',
  'UPLOADED',
  'TRANSCRIBING',
  'EXTRACTING',
  'REVIEW',
  'APPROVED',
  'FAILED',
]

export const AUDIO_SOURCE_LABELS: Record<MeetingAudioSourceValue, string> = {
  MIC: 'میکروفون',
  TAB: 'صدای تب مرورگر',
  UPLOAD: 'فایل بارگذاری‌شده',
}

/** §۵ — متن اعلام شفاهی که پیش از شروع ضبط باید خوانده شود؛ عیناً در Sheet
 * نشان داده می‌شود تا تیک رضایت یک تیک بی‌معنا نباشد. */
export const CONSENT_ANNOUNCEMENT =
  'این جلسه برای تهیه‌ی صورتجلسه ضبط و رونویسی می‌شود. صدا روی سرور خود دفتر می‌ماند و بیرون نمی‌رود، ' +
  'پس از ۳۰ روز خودکار پاک می‌شود و متن آن در سامانه نگه داشته می‌شود. اگر کسی مخالف است، اکنون بگوید.'

export const CONSENT_CHECKBOX_LABEL = 'متن بالا را برای حاضران خواندم و حاضران از ضبط آگاه شدند.'

/** متن زنده خام است — برچسب ثابت بالای ستون متن (§۶ ریسک «حلقه‌ی تکرار»). */
export const RAW_TRANSCRIPT_NOTE =
  'متن زنده خام است: اسم‌ها و عددها ممکن است غلط باشند و مبنای مصوبه نیست. متن قابل اتکا پس از جلسه با پاس دوم ساخته می‌شود.'

export const WAKE_LOCK_UNSUPPORTED_NOTE =
  'این مرورگر «روشن نگه‌داشتن صفحه» را پشتیبانی نمی‌کند؛ اگر صفحه خاموش شود ضبط قطع می‌شود. صفحه را باز و روشن نگه دارید.'

export const GAP_LABEL = 'جاافتاده'

export const LOCAL_GAP_HINT = 'این تکه برای جلو نیفتادن از زنده، در مرورگر رد شد.'

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

/** رقم لاتین ⇒ رقم فارسی (همان تابع `projects/_strings.ts`). */
export function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => PERSIAN_DIGITS[+d])
}

/** `[mm:ss]` ی §۲ — با رقم فارسی، همیشه دو رقمی. ساعت‌های بالای ۵۹ دقیقه
 * به `hh:mm:ss` می‌روند تا یک جلسه‌ی دو ساعته «۱۲۳:۴۵» نشود. */
export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const seconds = totalSeconds % 60
  const minutes = Math.floor(totalSeconds / 60) % 60
  const hours = Math.floor(totalSeconds / 3600)
  const two = (n: number) => String(n).padStart(2, '0')
  const base = hours > 0 ? `${two(hours)}:${two(minutes)}:${two(seconds)}` : `${two(minutes)}:${two(seconds)}`
  return toPersianDigits(base)
}

/** تاریخ و ساعت جلالی — قاعده‌ی ۷ ی AGENT_TEMPLATE. */
export function formatJalaliDateTime(iso: string): string {
  return toPersianDigits(toJalaliDateTime(iso))
}

export function formatDurationSec(seconds: number): string {
  return formatClock(seconds * 1000)
}

/** نمایش تأخیر سرور (`lagMs`) — §۲ «تأخیر وضعیت نمایش داده می‌شود». */
export function formatLag(lagMs: number): string {
  if (lagMs < 1000) return 'بی‌تأخیر'
  return `${toPersianDigits(String(Math.round(lagMs / 1000)))} ثانیه تأخیر`
}

/** رنگ نشان تأخیر: تا ۵ ثانیه طبیعی، تا ۱۵ ثانیه هشدار، بیشتر خطر. */
export function lagTone(lagMs: number): 'default' | 'warning' | 'danger' {
  if (lagMs <= 5_000) return 'default'
  if (lagMs <= 15_000) return 'warning'
  return 'danger'
}

export const SUGGESTION_CARD_TITLES = {
  QUESTION: 'بپرس',
  NOTE: 'نکته‌ها',
  TERM: 'واژگان',
  MY_NOTE: 'یادداشت من',
} as const

/** عنوان کارت «بپرس» در هر حالت — §۲.۳. */
export function askCardHint(kind: MeetingKindValue): string {
  if (kind === 'CLASS_TEACH') return 'سؤال برای سنجش فهم دانشجو'
  if (kind === 'CLASS_LEARN') return 'سؤال برای پرسیدن از استاد'
  return 'سؤال پیشنهادی برای همین لحظه‌ی جلسه'
}

export const EMPTY_LIST_HINTS = {
  QUESTION: 'هنوز سؤالی پیشنهاد نشده — چند دقیقه‌ی اول صرف شنیدن می‌شود.',
  NOTE: 'هنوز نکته‌ای ثبت نشده.',
  TERM: 'هنوز واژه‌ای استخراج نشده.',
  MY_NOTE: 'یادداشتی ندارید. دکمه‌ی میکروفون را بزنید و بگویید.',
} as const

/** پیام خطای فارسی خود سرور را نگه می‌دارد؛ fallback فقط وقتی بدنه خوانده نشد. */
export async function readApiMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string; error?: string }
    return body?.message || body?.error || fallback
  } catch {
    return fallback
  }
}

export const FALLBACK_ERRORS = {
  start: 'شروع ضبط زنده ممکن نشد.',
  chunk: 'فرستادن تکه‌ی صوتی ممکن نشد.',
  stop: 'پایان دادن به ضبط ممکن نشد.',
  create: 'ساخت جلسه ممکن نشد.',
  note: 'ثبت یادداشت ممکن نشد.',
  suggestion: 'ثبت وضعیت پیشنهاد ممکن نشد.',
  poll: 'دریافت پیشنهادهای تازه ممکن نشد.',
  micDenied: 'دسترسی به میکروفون رد شد. از نوار آدرس مرورگر اجازه بدهید.',
  micFailed: 'میکروفون باز نشد.',
  tabDenied: 'اشتراک صدای تب رد شد یا تب بدون صدا انتخاب شد. هنگام انتخاب تب، گزینه‌ی «اشتراک صدا» را بزنید.',
  sourceEnded: 'منبع صدا قطع شد (اشتراک تب بسته شد یا میکروفون جدا شد). برای ادامه، ضبط را دوباره شروع کنید.',
} as const
