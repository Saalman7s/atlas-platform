// lib/voice/errors.ts — card ۱۹. The one error shape every
// app/api/chat/transcribe/** path returns, same spirit as lib/ai/errors.ts
// (chatApiError) but deliberately a separate, smaller type: voice errors
// are never surfaced through the SSE/chat-message rendering card ۱۰ owns —
// card ۲۰ shows the Persian `message` directly in the composer, so the
// `message` field is NOT optional here the way chatApiError's is.
export type VoiceApiErrorCode =
  | 'no_workspace' // session user has no Membership
  | 'voice_not_allowed' // not OWNER and no active StaffAiAccess grant
  | 'voice_not_configured' // SMART_ORG_TRANSCRIBER_URL/_TOKEN unset
  | 'in_flight' // this user already has one transcription running
  | 'payload_too_large' // Content-Length, or the real byte count, over the cap
  | 'not_audio' // magic-byte sniff found no known audio container
  | 'bad_request' // malformed multipart body / missing `audio` field
  | 'model_unavailable' // passthrough: transcriber service, model not ready
  | 'busy' // passthrough: transcriber service, queue full
  | 'timeout' // passthrough: transcriber service, run exceeded its deadline
  | 'decode_failed' // passthrough: transcriber service, no .srt/.md produced
  | 'insufficient_memory' // passthrough: transcriber service, the memory gate refused this run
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
