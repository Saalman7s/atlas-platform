// src/client/strings.ts — Persian defaults for <DictationButton>, same
// wording smart-org's chat composer already shipped (card ۲۰). Any field
// can be overridden per-app via the `strings` prop.
export interface DictationStrings {
  micTitle: string
  empty: string
  error: string
  permissionDenied: string
  /** `{retentionDays}` is replaced at runtime by the server's reported value. */
  retentionNote: string
  insecureHint: string
}

export const defaultDictationStrings: DictationStrings = {
  micTitle: 'ضبط صدا',
  empty: 'متنی تشخیص داده نشد.',
  error: 'رونویسی با مشکل مواجه شد. دوباره امتحان کنید.',
  permissionDenied: 'دسترسی به میکروفون رد شد.',
  retentionNote: 'صدا برای مقایسه‌ی کیفیت رونویسی {retentionDays} روز نگه داشته و بعد خودکار پاک می‌شود.',
  insecureHint: 'مرورگر در این آدرس به میکروفون دسترسی نمی‌دهد؛ یک فایل صوتی آپلود کنید.',
}
