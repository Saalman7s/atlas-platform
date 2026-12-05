// Persian strings for card ۵۷'s "جدید" (new manager turn) dialog —
// pattern: `app/dashboard/console/_actions/strings.ts` (one static table +
// one upstream→Persian translation function per feature area).
import { toPersianDigits } from '@/app/dashboard/console/strings'

export const newSessionStrings = {
  /** کارت ۶۶: وقتی بیش از یک نمونه هست، ابتدا نمونه انتخاب می‌شود. */
  chooseInstance: 'نمونه را انتخاب کنید:',
  buttonLabel: 'نوبت تازه',
  buttonPending: 'در حال ساخت…',

  dialogTitle: 'نوبت تازه برای یک نقش',
  dialogDescription: 'نقش را انتخاب کنید؛ پل خودش تشخیص می‌دهد سشن موجود را بیدار کند یا جانشین بسازد.',
  searchPlaceholder: 'جست‌وجوی نقش…',
  noRoles: 'نقشی پیدا نشد.',
  /** A3: انتخابگر ایستگاه — فقط ایستگاه‌های مجازِ نمونه‌ی انتخاب‌شده. */
  chooseStation: 'ایستگاه (اختیاری):',
  defaultStation: 'همان ایستگاه قبلی',
  unverifiedBadge: 'تأییدنشده',
  unverifiedHint: 'این نقش هنوز بازبینی نشده — فعلاً برای ساخت نوبت قفل است.',
  startButton: 'شروع',
  starting: 'در حال شروع…',
  cancel: 'انصراف',

  wokenResult: (name: string) => `سشن «${name}» بیدار شد — کد تازه ساخته نشد.`,
  spawnedResult: (name: string) => `نوبت تازه ساخته شد: «${name}»`,

  rolesUnavailable: 'فهرست نقش‌های سازمان هنوز آماده نیست.',
  genericError: 'خطایی رخ داد.',
}

/**
 * Upstream→Persian translation for `POST /api/console/actions/new`
 * (card ۵۷'s own codes — a superset of `wake`'s codes (۴۸) PLUS the
 * closed-chain/successor codes card ۵۵ added). Mirrors
 * `_actions/strings.ts`'s `wakeErrorMessage` split: the route forwards
 * raw structured fields, this function formats them ONCE — never twice,
 * never a bare code/status reaching the dialog. `card:` every code in the
 * card's own error list is covered below; anything else falls through to
 * a message that still carries the code, never a bare "خطای عمومی".
 */
export function newSessionErrorMessage(
  code: string,
  extra?: { availableMb?: number | null; requiredMb?: number | null; error?: string | null },
): string {
  switch (code) {
    // wake path (card ۴۷/۴۸)
    case 'session_running':
      return 'این نقش همین حالا یک سشن زنده دارد؛ بیدارکردنش یک نسخه‌ی دوم می‌سازد. اگر پاسخ نمی‌دهد، اول ببندش.'
    case 'needs_confirmation':
      return 'سشن زنده‌ی این نقش پروسه‌ای ندارد؛ از صفحه‌ی کنسول با تیک «می‌دانم پروسه‌ای ندارد» بیدارش کنید.'
    case 'insufficient_memory': {
      const available = extra?.availableMb != null ? toPersianDigits(extra.availableMb) : '—'
      const required = extra?.requiredMb != null ? toPersianDigits(extra.requiredMb) : '—'
      return `حافظه‌ی آزاد سرور کافی نیست (${available} مگابایت آزاد، ${required} مگابایت لازم). یکی از سشن‌های دیگر را ببندید و دوباره تلاش کنید.`
    }
    case 'missing_respawn_flags':
      return 'پرچم‌های راه‌اندازی این نقش ثبت نشده‌اند؛ از ترمینال باید ادامه داده شود.'
    case 'session_not_found':
      return 'سشن این نقش دیگر پیدا نشد؛ شاید فهرست تازه نشده.'

    // successor path (card ۵۵)
    case 'no_such_chain':
      return 'این نقش هنوز هیچ سشنی نداشته — نوبت تازه فقط از روی یک زنجیره‌ی موجود ساخته می‌شود.'
    case 'role_not_in_ledger':
      return 'این نقش در دفتر اپ‌ها (apps.tsv) ثبت نشده؛ نوبت تازه ساخته نشد.'
    case 'ledger_claim_failed':
      return 'گرفتن کد تازه از دفتر ناموفق بود؛ دوباره تلاش کنید.'
    case 'apps_file_unavailable':
      return 'دفتر اپ‌ها در دسترس نیست؛ دوباره تلاش کنید.'

    // rate limits (both paths)
    case 'console_rate_limited':
    case 'write_rate_limited':
      return 'سقف درخواست‌های کنسول پر شد؛ کمی بعد دوباره تلاش کنید.'
    case 'wake_rate_limited':
      return 'سقف بیدارکردن پر شد؛ کمی بعد دوباره تلاش کنید.'
    case 'wake_daily_limit':
      return 'سهمیه‌ی امروزِ بیدارکردن پر شده؛ فردا دوباره تلاش کنید.'
    case 'successor_daily_limit':
      return 'سهمیه‌ی امروزِ ساخت نوبت تازه (سه مورد) پر شده؛ فردا دوباره تلاش کنید.'

    // registry
    case 'roles_unavailable':
      return 'فهرست نقش‌های سازمان هنوز آماده نیست.'
    case 'request_in_progress':
      return 'یک درخواست برای همین نقش هنوز در جریان است؛ چند لحظه صبر کنید.'

    // A3
    case 'station_not_allowed':
      return 'این ایستگاه برای نمونه‌ی شما مجاز نیست؛ یکی از ایستگاه‌های فهرست را انتخاب کنید.'

    default:
      return extra?.error ? `خطای کنسول: ${extra.error}` : `خطای کنسول (${code}) رخ داد.`
  }
}
