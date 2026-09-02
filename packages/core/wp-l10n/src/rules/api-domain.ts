import type { RegexRule } from './types'

// منبع: dev/change-to-payamchin.ir.py (case-insensitive re.sub روی api.wordpress.org)
// commit 1b4f97e در مخزن مبدأ — ۲۳ فایل .php
export const apiDomainRule: RegexRule = {
  id: 'api-domain',
  category: 'api-domain',
  description: 'دامنه‌ی API وردپرس (api.wordpress.org) با میزبان API مخزن جایگزین می‌شود',
  files: ['**/*.php', '**/*.js', '**/*.css', '**/*.json', '**/*.html'],
  strategy: 'regex',
  replacements: (params) => [{ pattern: /api\.wordpress\.org/gi, replace: params.apiHost }],
}
