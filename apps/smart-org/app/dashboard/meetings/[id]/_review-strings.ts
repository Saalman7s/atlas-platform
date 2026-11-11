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
