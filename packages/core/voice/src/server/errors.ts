// src/server/errors.ts — the one error shape a voice-transcription API route
// returns. Deliberately a small, standalone type (not merged into any app's
// generic API-error type): a voice error is shown verbatim in Persian by
// the calling UI, so `message` is never optional here.
export type VoiceApiErrorCode =
  | 'no_workspace' // session user has no workspace/membership
  | 'voice_not_allowed' // caller policy: this user may not use voice
  | 'voice_not_configured' // transcriber URL/token unset
  | 'in_flight' // this user already has one transcription running
  | 'payload_too_large' // Content-Length, or the real byte count, over the cap
  | 'not_audio' // magic-byte sniff found no known audio container
  | 'bad_request' // malformed multipart body / missing `audio` field
  | 'model_unavailable' // passthrough: transcriber service, model not ready
  | 'busy' // passthrough: transcriber service, queue full
  | 'timeout' // passthrough: transcriber service, run exceeded its deadline
  | 'decode_failed' // passthrough: transcriber service, no transcript produced
  | 'insufficient_memory' // passthrough: transcriber service, memory gate refused this run
  | 'upstream_error' // transcriber service unreachable or answered something else

export interface VoiceApiError {
  error: VoiceApiErrorCode
  status: number
  message: string
}

const PERSIAN_MESSAGES: Record<VoiceApiErrorCode, string> = {
  no_workspace: 'کاربر شما به هیچ سازمانی وصل نیست.',
  voice_not_allowed: 'دسترسی به رونویسی صوتی برای شما فعال نیست. از مدیر سازمان بخواهید آن را فعال کند.',
  voice_not_configured: 'سرویس رونویسی صوتی روی این سامانه تنظیم نشده است.',
  in_flight: 'یک رونویسی صوتی از شما در حال انجام است؛ صبر کنید تا تمام شود.',
  payload_too_large: 'فایل صوتی بیش از حد مجاز است.',
  not_audio: 'فایل انتخاب‌شده صوتی شناخته‌نشد.',
  bad_request: 'درخواست نامعتبر است.',
  model_unavailable: 'مدل رونویسی هنوز آماده نیست؛ کمی بعد دوباره تلاش کنید.',
  busy: 'سرویس رونویسی مشغول است؛ کمی بعد دوباره تلاش کنید.',
  timeout: 'رونویسی بیش از حد طول کشید.',
  decode_failed: 'فایل صوتی رمزگشایی نشد.',
  insufficient_memory: 'حافظهٔ آزاد سرور برای رونویسی کافی نیست؛ کمی بعد دوباره تلاش کنید.',
  upstream_error: 'سرویس رونویسی صوتی پاسخ نداد.',
}

export function voiceApiError(error: VoiceApiErrorCode, status: number, message?: string): VoiceApiError {
  return { error, status, message: message || PERSIAN_MESSAGES[error] }
}
