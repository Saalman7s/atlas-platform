import { join } from 'node:path'
import type { AddFilesRule, StructuralRule } from './types'

// منبع: مقایسه‌ی مستقیم wp-includes/script-loader.php در ground truth با درخت خام
// ۶.۹. ثبت استایل vazirmatn سه جای دست‌نویس را عوض می‌کند — نه یک regex ساده روی
// یک مقدار ثابت، بلکه درج/پیش‌افزودن رشته‌ی 'vazirmatn' در سه آرایه‌ی وابستگی و
// یک بلوک ثبت جدید. به همین دلیل نوع قاعده‌ی «structural» لازم است: لنگر-محور،
// idempotent، و اگر لنگر پیدا نشود (یعنی ساختار script-loader.php در نسخه‌ی بعدی
// وردپرس تغییر کرده) باید با صدای بلند خطا بدهد — نه بی‌صدا رد شود.
export const vazirmatnScriptLoaderRule: StructuralRule = {
  id: 'vazirmatn-script-loader',
  category: 'structural',
  description: 'ثبت دست‌نویس استایل vazirmatn در wp-includes/script-loader.php: سه پیش‌افزودن به آرایه‌ی وابستگی + یک بلوک ثبت جدید',
  files: ['wp-includes/script-loader.php'],
  strategy: 'structural',
  edits: () => [
    {
      id: 'wp-admin-deps',
      anchor:
        "array( 'dashicons', 'common', 'forms', 'admin-menu', 'dashboard', 'list-tables', 'edit', 'revisions', 'media', 'themes', 'about', 'nav-menus', 'widgets', 'site-icon', 'l10n' )",
      replacement:
        "array( 'vazirmatn','dashicons', 'common', 'forms', 'admin-menu', 'dashboard', 'list-tables', 'edit', 'revisions', 'media', 'themes', 'about', 'nav-menus', 'widgets', 'site-icon', 'l10n' )",
      alreadyApplied: "'vazirmatn','dashicons', 'common'",
      occurrences: 1,
    },
    {
      id: 'login-install-deps',
      anchor: "array( 'dashicons', 'buttons', 'forms', 'l10n' )",
      replacement: "array( 'vazirmatn', 'dashicons', 'buttons', 'forms', 'l10n' )",
      alreadyApplied: "array( 'vazirmatn', 'dashicons', 'buttons', 'forms', 'l10n' )",
      occurrences: 2,
    },
    {
      id: 'vazirmatn-style-registration',
      anchor: '\t$styles->add( \'dashicons\', "/wp-includes/css/dashicons$suffix.css" );\n\n\t// Includes CSS.',
      replacement:
        '\t$styles->add( \'dashicons\', "/wp-includes/css/dashicons$suffix.css" );\n\n\t// Payamchin fonts\n\t$styles->add( \'vazirmatn\', "/wp-includes/css/dist/payamchin/payamchin-fonts$suffix.css" );\n\n\t// Includes CSS.',
      alreadyApplied: '// Payamchin fonts',
      occurrences: 1,
    },
  ],
}

// فایل‌های فونت (وزیرمتن/یکان) و CSS ثبت‌شان در دانلود خام انگلیسی اصلاً وجود
// ندارند — محصول دست‌نویس فورک‌اند، نه بالادست. assetsDir دقیقاً ساختار
// wp-includes/fonts و wp-includes/css/dist/payamchin را آینه می‌کند.
export const vazirmatnFontAssetsRule: AddFilesRule = {
  id: 'vazirmatn-font-assets',
  category: 'structural',
  description: 'فونت‌های وزیرمتن/یکان و CSS ثبت‌شان (wp-includes/fonts, wp-includes/css/dist/payamchin) به خروجی افزوده می‌شوند',
  strategy: 'add-files',
  assetsDir: join(__dirname, '..', '..', 'assets'),
}
