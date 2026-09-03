import type { RegexRule } from './types'

// wp-config-sample.php تنها فایل هسته‌ی وردپرس ۶.۹ است که با پایان‌خط CRLF توزیع
// می‌شود (میراث سازگاری با ویندوز). ground truth آن را به LF نرمال کرده — احتمالاً
// دستی یا با تنظیمات git core.autocrlf، نه با اسکریپت‌های dev/. کشف شد با مقایسه‌ی
// خروجی خام تبدیل‌شده در برابر ground truth: کل فایل به‌عنوان content-mismatch
// یک‌پارچه ظاهر می‌شد چون فقط پایان‌خط فرق داشت، نه محتوا.
export const lineEndingNormalizationRule: RegexRule = {
  id: 'line-ending-normalization',
  category: 'line-endings',
  description: 'پایان‌خط CRLF در wp-config-sample.php به LF نرمال می‌شود',
  files: ['wp-config-sample.php'],
  strategy: 'regex',
  replacements: () => [{ pattern: /\r\n/g, replace: '\n' }],
}
