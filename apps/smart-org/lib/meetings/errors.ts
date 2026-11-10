// lib/meetings/errors.ts — the one error shape every `app/api/meetings/**`
// route returns as plain JSON. Same discipline as `lib/voice/errors.ts` /
// `lib/ai/errors.ts`: a typed code union, a Persian message for every one
// of them, and a single `meetingApiError()` constructor so no route hand-
// rolls its own status/message pair.
export type MeetingApiErrorCode =
  | 'auth_required' // no session
  | 'no_workspace' // session has no Membership (e.g. a PlatformAdmin)
  | 'not_found' // meeting doesn't exist, or isn't visible to this caller (§۵ access)
  | 'bad_request' // malformed/missing body field
  | 'consent_required' // §۵: "attendees informed of recording" checkbox must be true
  | 'not_live' // action valid only while Meeting.status === LIVE
  | 'live_not_configured' // SMART_ORG_TRANSCRIBER_URL/_TOKEN unset
  // passthrough from the transcriber live service, `lib/meetings/live-client.ts`-mapped
  | 'live_busy' // 409 — the service already has a different live session open (only one at a time)
  | 'model_unavailable' // 503
  | 'insufficient_memory' // 503
  | 'session_not_found' // 404 — unknown session id (should self-heal via reopen; surfaced only if that also fails)
  | 'upstream_error' // service unreachable or answered something unexpected

export interface MeetingApiError {
  error: MeetingApiErrorCode
  status: number
  message: string
}

const PERSIAN_MESSAGES: Record<MeetingApiErrorCode, string> = {
  auth_required: 'برای دیدن این بخش باید وارد شوید.',
  no_workspace: 'کاربر شما به هیچ سازمانی وصل نیست.',
  not_found: 'این جلسه پیدا نشد.',
  bad_request: 'درخواست نامعتبر است.',
  consent_required: 'پیش از شروع باید تیک «حاضران از ضبط آگاه شدند» را بزنید.',
  not_live: 'این جلسه در حال ضبط زنده نیست.',
  live_not_configured: 'سرویس رونویسی زنده روی این سامانه تنظیم نشده است.',
  live_busy: 'سرویس رونویسی زنده مشغول یک نشست دیگر است؛ کمی بعد دوباره تلاش کنید.',
  model_unavailable: 'مدل رونویسی هنوز آماده نیست؛ کمی بعد دوباره تلاش کنید.',
  insufficient_memory: 'حافظهٔ آزاد سرور برای رونویسی زنده کافی نیست؛ کمی بعد دوباره تلاش کنید.',
  session_not_found: 'نشست رونویسی زنده پیدا نشد؛ دوباره تلاش کنید.',
  upstream_error: 'سرویس رونویسی زنده پاسخ نداد.',
}

export function meetingApiError(error: MeetingApiErrorCode, status: number, message?: string): MeetingApiError {
  return { error, status, message: message || PERSIAN_MESSAGES[error] }
}

const LIVE_ERROR_CODES: readonly MeetingApiErrorCode[] = [
  'live_busy',
  'model_unavailable',
  'insufficient_memory',
  'session_not_found',
  'upstream_error',
]

/** `live-client.ts`'s `LiveTranscriberError` mirrors these five codes 1:1
 * (its own doc comment) — this is the one place that trusts that mapping,
 * so every `app/api/meetings/[id]/live/**` route goes through it instead of
 * re-deriving the cast itself. An unrecognised code (the service answering
 * with something this app has never seen) falls back to `upstream_error`
 * rather than throwing a cast error out of a route handler. */
export function meetingApiErrorFromLiveTranscriber(error: { code: string; status: number; message: string }): MeetingApiError {
  const code = (LIVE_ERROR_CODES as readonly string[]).includes(error.code)
    ? (error.code as MeetingApiErrorCode)
    : 'upstream_error'
  return meetingApiError(code, error.status, error.message)
}
