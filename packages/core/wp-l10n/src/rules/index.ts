import { apiDomainRule } from './api-domain'
import { staticDomainRule } from './static-domain'
import { brandingRules } from './branding'
import { persianFontRtlRule } from './persian-font'
import { persianInstallSettingsRule } from './persian-install'
import { lineEndingNormalizationRule } from './line-endings'
import { vazirmatnScriptLoaderRule, vazirmatnFontAssetsRule } from './structural-vazirmatn'
import {
  l10nFaLanguageDropdownRule,
  siteHealthFakePluginDomainRule,
  fileSignedHostsDuplicateRule,
  helloDollyRemoveTextDomainRule,
} from './structural-misc'
import { removeAkismetRule } from './remove-akismet'
import type { Rule } from './types'

export * from './types'
export { apiDomainRule } from './api-domain'
export { staticDomainRule } from './static-domain'
export { brandingDomainRule, brandingEnRule, brandingFaRule, brandingRules } from './branding'
export { persianFontRtlRule } from './persian-font'
export { persianInstallSettingsRule } from './persian-install'
export { lineEndingNormalizationRule } from './line-endings'
export { vazirmatnScriptLoaderRule, vazirmatnFontAssetsRule } from './structural-vazirmatn'
export {
  l10nFaLanguageDropdownRule,
  siteHealthFakePluginDomainRule,
  fileSignedHostsDuplicateRule,
  helloDollyRemoveTextDomainRule,
} from './structural-misc'
export { removeAkismetRule } from './remove-akismet'

// ترتیب اهمیت دارد:
// ۱. line-ending-normalization باید اول اجرا شود تا بقیه‌ی قواعد روی متن تمیز
//    (LF) کار کنند.
// ۲. api-domain باید پیش از branding اجرا شود، وگرنه branding-domain رشته‌ی
//    api.wordpress.org را هم می‌گیرد (هر دو الگو روی «wordpress.org» تطبیق
//    می‌خورند).
// ۳. قواعد structural باید *بعد* از قواعد regex اجرا شوند — چند لنگر
//    (مثل file-signed-hosts-duplicate) روی متنِ پس از تبدیل دامنه کار می‌کنند،
//    نه متن خام.
// ۴. remove-files و add-files ترتیب‌شان با بقیه مهم نیست (فایل‌های متفاوتی را
//    لمس می‌کنند) — در انتها اجرا می‌شوند.
export const allRules: Rule[] = [
  lineEndingNormalizationRule,
  apiDomainRule,
  staticDomainRule,
  ...brandingRules,
  persianFontRtlRule,
  persianInstallSettingsRule,
  vazirmatnScriptLoaderRule,
  l10nFaLanguageDropdownRule,
  siteHealthFakePluginDomainRule,
  fileSignedHostsDuplicateRule,
  helloDollyRemoveTextDomainRule,
  removeAkismetRule,
  vazirmatnFontAssetsRule,
]
