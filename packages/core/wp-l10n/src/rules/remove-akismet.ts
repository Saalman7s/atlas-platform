import type { RemoveFilesRule } from './types'

// منبع: مقایسه‌ی مستقیم wp-content/plugins/akismet با ground truth — کل پلاگین
// (۳۹ فایل) در فورک حذف شده، نه بومی‌سازی شده. یک تصمیم آگاهانه است (Akismet به
// کلید API خودِ Automattic وابسته است و برای این مخزن معنا ندارد)، نه یک قاعده‌ی
// جانیفتاده — به همین دلیل «remove-files» است، نه یک استثنای صرفاً مستندشده.
export const removeAkismetRule: RemoveFilesRule = {
  id: 'remove-akismet',
  category: 'remove-files',
  description: 'پلاگین Akismet (پیش‌فرض هسته‌ی وردپرس) به‌طور کامل از خروجی حذف می‌شود',
  files: ['wp-content/plugins/akismet/**'],
  strategy: 'remove-files',
}
