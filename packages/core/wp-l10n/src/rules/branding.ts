import type { RegexRule } from './types'

// منبع: commit bb8dd8f («جایگزینی») در مخزن مبدأ — ۲۸۵ فایل.
// هر زیردامنه‌ی wordpress.org (learn.، make.، downloads.، ps.، یا بدون زیردامنه) به
// همان زیردامنه زیر brandDomain تبدیل می‌شود؛ چون فقط پسوند «wordpress.org» جایگزین
// می‌شود، بخش زیردامنه دست‌نخورده می‌ماند. باید بعد از api-domain اجرا شود، وگرنه
// api.wordpress.org را هم می‌گیرد (تداخل با قاعده‌ی api-domain).
// ⚠️ .txt و .crt به‌عمد به فهرست پسوندهای dev/change-to-payamchin.ir.py اضافه شدند:
// آزمون پذیرش روی مخزن مبدأ (license.txt، readme.txt قالب‌ها، ca-bundle.crt) نشان داد
// دامنه/برند در این فایل‌ها هم دستی جایگزین شده بود، هرچند اسکریپت مبدأ پوشش نمی‌داد.
const BRANDING_FILES = ['**/*.php', '**/*.js', '**/*.css', '**/*.json', '**/*.html', '**/*.txt', '**/*.crt']

export const brandingDomainRule: RegexRule = {
  id: 'branding-domain',
  category: 'branding',
  description: 'خانواده‌ی دامنه‌ی wordpress.org (learn./make./downloads./ps./بدون زیردامنه) با brandDomain جایگزین می‌شود',
  files: BRANDING_FILES,
  strategy: 'regex',
  replacements: (params) => [{ pattern: /wordpress\.org/g, replace: params.brandDomain }],
}

// منبع: commit e813302 («تغییر WordPress به PayamChin») — ۱۰۰۷ فایل.
// حساس به بزرگی/کوچکی حروف و فقط واژه‌ی دقیق «WordPress» (نه «wordpress» در مسیر URL
// مثل wordpress-6.9-field-guide که دست‌نخورده می‌ماند — طبق شواهد دیف مبدأ).
export const brandingEnRule: RegexRule = {
  id: 'branding-en',
  category: 'branding',
  description: 'واژه‌ی دقیق «WordPress» با نام برند انگلیسی جایگزین می‌شود',
  files: BRANDING_FILES,
  strategy: 'regex',
  replacements: (params) => [{ pattern: /\bWordPress\b/g, replace: params.brandNameEn }],
}

// منبع: commit fd6e6b8 («تغییر وردپرس به پیامچین») — فقط فایل‌های ترجمه (.po/.l10n.php)
// زیر wp-content/languages، ۱۰ فایل. به‌علاوه commit 2b7e82d که آرتیفکت جایگزینی
// دوباره را پاک می‌کند: رشته‌ی مبدأ «وردپرس فارسی» (یعنی «نگارش فارسی وردپرس») بعد از
// جایگزینی اول به «پیامچین فارسی» تبدیل می‌شد که زائد است؛ باید حتماً بعد از
// جایگزینی اصلی اجرا شود (ترتیب در آرایه‌ی replacements حفظ می‌شود).
export const brandingFaRule: RegexRule = {
  id: 'branding-fa',
  category: 'branding',
  description: 'واژه‌ی «وردپرس» در فایل‌های ترجمه با نام برند فارسی جایگزین می‌شود، به‌علاوه پاک‌سازی آرتیفکت «برند فارسی» زائد',
  files: ['wp-content/languages/**/*.po', 'wp-content/languages/**/*.l10n.php'],
  strategy: 'regex',
  replacements: (params) => [
    { pattern: /وردپرس/g, replace: params.brandNameFa },
    { pattern: new RegExp(`${params.brandNameFa} فارسی`, 'g'), replace: params.brandNameFa },
  ],
}

export const brandingRules: RegexRule[] = [brandingDomainRule, brandingEnRule, brandingFaRule]
