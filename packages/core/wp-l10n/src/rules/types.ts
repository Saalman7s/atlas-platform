export interface MirrorParams {
  apiHost: string
  staticHost: string
  brandDomain: string
  brandNameEn: string
  brandNameFa: string
}

export const defaultMirrorParams: MirrorParams = {
  apiHost: 'api.payamchin.ir',
  staticHost: 's.payamchin.ir',
  brandDomain: 'payamchin.ir',
  brandNameEn: 'PayamChin',
  brandNameFa: 'پیامچین',
}

export interface Replacement {
  pattern: RegExp
  replace: string
}

export interface RegexRule {
  id: string
  category: string
  description: string
  files: string[]
  strategy: 'regex'
  replacements(params: MirrorParams): Replacement[]
}

export interface RtlSiblingOnlyRule {
  id: string
  category: string
  description: string
  files: string[]
  strategy: 'rtl-sibling-only'
  replacements(params: MirrorParams, isMinified: boolean): Replacement[]
}

// یک درج/ویرایش دست‌نویس، لنگر-محور (نه شماره‌خط). idempotent: اگر alreadyApplied
// در محتوا باشد، یعنی قبلاً اعمال شده و باید رد شود. اگر anchor پیدا نشود (و
// alreadyApplied هم نباشد) یعنی ساختار بالادست تغییر کرده — باید با صدای بلند خطا
// بدهد، نه بی‌صدا رد شود؛ همین ویژگی کل ارزش این نوع قاعده است.
export interface StructuralEdit {
  id: string
  anchor: string
  replacement: string
  alreadyApplied: string
  occurrences?: number
}

export interface StructuralRule {
  id: string
  category: string
  description: string
  files: string[]
  strategy: 'structural'
  edits(params: MirrorParams): StructuralEdit[]
}

// حذف قطعی یک زیردرخت/فایل از خروجی (مثل Akismet که آگاهانه از فورک حذف شده).
export interface RemoveFilesRule {
  id: string
  category: string
  description: string
  files: string[]
  strategy: 'remove-files'
}

// افزودن فایل‌های ثابت (باینری یا متنی) که در دانلود خام وردپرس اصلاً وجود ندارند
// و محصول دست‌نویس فورک‌اند (مثل فونت‌های وزیرمتن/یکان و CSS ثبت‌شان). assetsDir
// دقیقاً ساختار مسیر هدف را (نسبت به ریشه‌ی درخت خروجی) آینه می‌کند — کپی
// بازگشتی، بدون نیاز به فهرست فایل به فایل. فایل‌های مبدأ در
// packages/core/wp-l10n/assets/ نگه‌داری می‌شوند، نه در src/.
export interface AddFilesRule {
  id: string
  category: string
  description: string
  strategy: 'add-files'
  assetsDir: string
}

export type Rule = RegexRule | RtlSiblingOnlyRule | StructuralRule | RemoveFilesRule | AddFilesRule
