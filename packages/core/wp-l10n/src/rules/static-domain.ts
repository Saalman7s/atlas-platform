import type { RegexRule } from './types'

// منبع: commit 9f2b2ad در مخزن مبدأ — دامنه‌ی استاتیک دارایی‌های وردپرس (s.w.org).
// ⚠️ پیام کامیت می‌گوید «به s.payamchin.org» ولی خودِ دیف نشان می‌دهد جایگزین نهایی
// s.payamchin.ir بوده (تأیید با git show 9f2b2ad در مخزن مبدأ) — پیام کامیت گمراه‌کننده است.
export const staticDomainRule: RegexRule = {
  id: 'static-domain',
  category: 'static-domain',
  description: 'دامنه‌ی استاتیک دارایی‌های هسته (s.w.org) با CDN استاتیک مخزن جایگزین می‌شود',
  files: ['**/*.php', '**/*.js', '**/*.css'],
  strategy: 'regex',
  replacements: (params) => [{ pattern: /s\.w\.org/g, replace: params.staticHost }],
}
