// Persian strings for the review UI (card 8a). Card says strings go in
// `_strings.ts`, but that file lives at `meetings/` scope (outside card 8a's
// paths). To avoid a parallel-worker conflict the review-only strings live
// here; `_strings.ts`'s helpers (formatJalaliDateTime, formatDurationSec,
// toPersianDigits, formatClock) are re-exported for convenience.
export {
  formatJalaliDateTime,
  formatDurationSec,
  formatClock,
  toPersianDigits,
  MEETING_KIND_LABELS,
  MEETING_STATUS_LABELS,
  AUDIO_SOURCE_LABELS,
} from '../_strings'

import type { MeetingItemKindValue, MeetingItemStateValue, AiRouteValue } from './_review-types'

export const ITEM_KIND_LABELS: Record<MeetingItemKindValue, string> = {
  DECISION: 'مصوبه',
  TASK: 'تسک',
  QUESTION: 'پرسش',
}

export const ITEM_STATE_LABELS: Record<MeetingItemStateValue, string> = {
  PROPOSED: 'پیشنهاد',
  EDITED: 'ویرایش‌شده',
  REJECTED: 'ردشده',
  APPROVED: 'تأیید',
  PUSHED: 'ارسال‌شده',
}

export const AI_ROUTE_LABELS: Record<string, string> = {
  CLAUDE: 'Claude (ایستگاه)',
  OLLAMA: 'Ollama (محلی)',
}

export function formatAiRoute(route: AiRouteValue | null): string {
  if (!route) return '—'
  return AI_ROUTE_LABELS[route] ?? route
}

// ── Tab labels ──────────────────────────────────────────────────────────────
export const TAB_SUMMARY = 'خلاصه'
export const TAB_ITEMS = 'مصوبه‌ها و تسک‌ها'
export const TAB_TRANSCRIPT = 'متن' // placeholder — filled by card 8b
export const TAB_NOTES = 'جزوه' // placeholder — filled by card 8b

// ── Status card labels ──────────────────────────────────────────────────────
export const PROCESSING_TITLE = 'در حال پردازش'
export const PROCESSING_TRANSCRIBING = 'صدای جلسه در حال رونویسی است…'
export const PROCESSING_EXTRACTING = 'در حال استخراج مصوبه‌ها و تسک‌ها…'
export const PROCESSING_REFRESH_HINT = 'صفحه هر ۱۰ ثانیه به‌روز می‌شود.'

export const FAILED_TITLE = 'پردازش ناموفق بود'
export const FAILED_HINT = 'با مدیر سامانه تماس بگیرید.'

// ── Summary tab ─────────────────────────────────────────────────────────────
export const SUMMARY_LABEL = 'خلاصه'
export const SUMMARY_EMPTY = 'خلاصه‌ای استخراج نشد.'
export const ATTENDEES_LABEL = 'حاضران'
export const ATTENDEES_EMPTY = 'بدون حاضر ثبت‌شده'
export const DURATION_LABEL = 'مدت'
export const DURATION_UNKNOWN = '—'
export const LLM_ROUTE_LABEL = 'مسیر هوش مصنوعی'
export const DATE_LABEL = 'تاریخ'

// ── Items tab ───────────────────────────────────────────────────────────────
export const ITEMS_EMPTY_MEETING = 'هیچ مصوبه یا تسکی استخراج نشده.'
export const ITEMS_EMPTY_CLASS = 'در حالت کلاس تسک‌ها در دسترس نیستند.'
export const ITEMS_COL_KIND = 'نوع'
export const ITEMS_COL_TEXT = 'متن'
export const ITEMS_COL_QUOTE = 'نقل‌قول'
export const ITEMS_COL_ASSIGNEE = 'مسئول'
export const ITEMS_COL_DUE = 'سررسید'
export const ITEMS_COL_STATUS = 'وضعیت'
export const ITEMS_COL_ACTIONS = 'عملیات'
export const ITEMS_DRAFT_BADGE = 'پیش‌نویس'
export const ITEMS_ACCEPT_BTN = 'پذیرش'
export const ITEMS_REJECT_BTN = 'رد'
export const ITEMS_EDIT_SAVE = 'ذخیره'
export const ITEMS_EDIT_CANCEL = 'لغو'
export const ITEMS_EDIT_PLACEHOLDER = 'متن را ویرایش کنید…'
export const ITEMS_ASSIGNEE_PLACEHOLDER = 'انتخاب مسئول'
export const ITEMS_DUE_PLACEHOLDER = 'انتخاب سررسید'
export const ITEMS_SAVE_ERROR = 'ذخیره‌ی تغییرات ممکن نشد.'
export const ITEMS_STATE_ERROR = 'تغییر وضعیت ممکن نشد.'
export const ITEMS_READONLY_HINT = 'این ردیف تأیید یا ارسال شده و فقط‌خواندنی است.'

// ── Review page header ───────────────────────────────────────────────────────
export const REVIEW_PAGE_DESCRIPTION = 'بازبینی جلسه'

// ── Transcript tab (card 8b) ─────────────────────────────────────────────────
export const TRANSCRIPT_LOADING = 'متن جلسه در حال بارگذاری است…'
export const TRANSCRIPT_EMPTY = 'متنی برای این جلسه ثبت نشده.'
export const TRANSCRIPT_LIVE_ONLY_BANNER = 'متن زنده — پاس دوم هنوز آماده نیست'
export const TRANSCRIPT_AUDIO_DELETED = 'صوت پس از ۳۰ روز حذف شد و قابل پخش نیست.'
export const TRANSCRIPT_PLAY_PART = 'پخش از این لحظه'
export const TRANSCRIPT_SEARCH_PLACEHOLDER = 'جستجو در متن…'
export const TRANSCRIPT_LOAD_ERROR = 'بارگذاری متن ممکن نشد.'
export const TRANSCRIPT_AUDIO_ERROR = 'خطا در پخش صوت.'
export const TRANSCRIPT_NO_PART = 'پخشی انتخاب نشده.'
export const TRANSCRIPT_RESULTS_SUFFIX = 'مورد یافت شد'
export const TRANSCRIPT_SEEK_LABEL = 'برو به ثانیه'

// ── Notes tab / class notes (card 8b) ────────────────────────────────────────
export const NOTES_LOADING = 'جزوه در حال بارگذاری است…'
export const NOTES_EMPTY = 'جزوه‌ای برای این کلاس استخراج نشده.'
export const NOTES_SUMMARY_LABEL = 'خلاصه‌ی کلاس'
export const NOTES_KEYPOINTS_LABEL = 'نکات کلیدی'
export const NOTES_VOCAB_LABEL = 'واژگان'
export const NOTES_VOCAB_COL_TERM = 'اصطلاح'
export const NOTES_VOCAB_COL_MEANING = 'معنی'
export const NOTES_QUESTIONS_LABEL = 'سؤال‌های بی‌پاسخ'
export const NOTES_SUGGESTIONS_LABEL = 'پیشنهادهای جلسه‌ی بعد'
export const NOTES_DOWNLOAD_BTN = 'دانلود Markdown'
export const NOTES_NOT_CLASS = 'جزوه فقط برای جلسه‌های کلاسی موجود است.'

// ── FAILED banner in review tabs (card 8b) ──────────────────────────────────
export const REVIEW_FAILED_TITLE = 'استخراج مصوبه‌ها ناموفق بود'
export const REVIEW_FAILED_HINT = 'متن جلسه در صورت وجود در تب «متن» قابل مشاهده است. برای بررسی بیشتر با مدیر سامانه تماس بگیرید.'
