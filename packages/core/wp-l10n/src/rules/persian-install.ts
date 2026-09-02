import type { RegexRule } from './types'

// منبع: commit 2e52877 («تغییر تنظیمات اولیه نصب مناسب فارسی») — نسخه‌ی نهایی، پس از
// ارتقای هسته به ۶.۹ (commit d69b266). نسخه‌ی قبلی از همین قاعده (commit a104974،
// پیش از ارتقا) یک تایپوی مخرب در wp-admin/setup-config.php داشت
// ($language تبدیل شد به $lafnguage) که با ارتقای هسته خودبه‌خود پاک شد — عمداً پورت نشد.
// فقط wp-admin/includes/schema.php در تابع populate_options دست‌نخورده باقی مانده و
// معتبر است. الگو مستقل از فاصله‌گذاری ستونی آرایه نوشته شده تا با درریفت نسخه‌های
// وردپرس (۶.۹ در مبدأ در برابر ۶.۹.۴ در درخت خام تست) هم کار کند.
export const persianInstallSettingsRule: RegexRule = {
  id: 'persian-install-settings',
  category: 'persian-install',
  description: 'قالب تاریخ/ساعت پیش‌فرض نصب به شمسی‌سازگار تغییر می‌کند و آواتار پیش‌فرض خاموش می‌شود',
  files: ['wp-admin/includes/schema.php'],
  strategy: 'regex',
  replacements: () => [
    { pattern: /(__\(\s*)'F j, Y'(\s*\))/g, replace: "$1'Y/m/d'$2" },
    { pattern: /(__\(\s*)'g:i a'(\s*\))/g, replace: "$1'H:i'$2" },
    { pattern: /(__\(\s*)'F j, Y g:i a'(\s*\))/g, replace: "$1'Y/m/d H:i'$2" },
    { pattern: /('show_avatars'\s*=>\s*)'1'/g, replace: "$1'0'" },
  ],
}
