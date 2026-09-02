import { apiDomainRule } from './api-domain'
import { staticDomainRule } from './static-domain'
import { brandingRules } from './branding'
import { persianFontRtlRule } from './persian-font'
import { persianInstallSettingsRule } from './persian-install'
import type { Rule } from './types'

export * from './types'
export { apiDomainRule } from './api-domain'
export { staticDomainRule } from './static-domain'
export { brandingDomainRule, brandingEnRule, brandingFaRule, brandingRules } from './branding'
export { persianFontRtlRule } from './persian-font'
export { persianInstallSettingsRule } from './persian-install'

// ترتیب اهمیت دارد: api-domain باید پیش از branding-domain اجرا شود، وگرنه
// branding-domain رشته‌ی api.wordpress.org را هم می‌گیرد (هر دو الگو روی
// «wordpress.org» تطبیق می‌خورند).
export const allRules: Rule[] = [
  apiDomainRule,
  staticDomainRule,
  ...brandingRules,
  persianFontRtlRule,
  persianInstallSettingsRule,
]
