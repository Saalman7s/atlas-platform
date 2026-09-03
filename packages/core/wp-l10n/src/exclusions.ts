// این فایل «سطل سوم» فاز ۱ سند WP_LOCALIZATION.md است: هر تفاوت باقی‌مانده‌ای که
// verify.ts بین خروجی خط‌لوله و ground truth پیدا می‌کند، یا باید با یک قاعده
// جذب شود (needs-rule → پیاده‌سازی در src/rules/) یا این‌جا با دلیل مستند شود.
// خروجی نهایی verify باید «دیف غیرقابل‌توضیح = صفر» باشد، نه «کل دیف = صفر».
//
// دو دسته:
// - upstream-fetch: چیزی که در دانلود خام انگلیسی وردپرس اصلاً وجود ندارد
//   (بستهٔ زبان fa_IR، تم‌های پیش‌فرضِ کنارگذاشته‌شده از زیپ رسمی) — نیاز به گام
//   واکشی جداگانه دارد، به‌عمد به فاز ۲ (services/wp-mirror) موکول شده چون
//   wp-l10n طبق بخش ۳ سند فقط «خط لولهٔ تبدیل» است، نه دانلودکننده.
// - explicit-exclusion: تفاوتی که ربطی به بومی‌سازی ندارد (کدِ ابزار مخزن، یا
//   drift نسخهٔ زیرمجموعه‌ای که در دانلود خام امروز با نسخهٔ بسته‌بندی‌شده در
//   فورک فرق دارد) و به‌عمد پورت نمی‌شود.
export type ExclusionBucket = 'upstream-fetch' | 'explicit-exclusion'

export interface ExclusionEntry {
  pattern: string
  bucket: ExclusionBucket
  reason: string
}

export const defaultExclusions: ExclusionEntry[] = [
  // --- repo tooling / پیکربندی deploy، هرگز بخشی از خروجی هستهٔ وردپرس نیست ---
  // (package.ts هم همین‌ها را از EXCLUDE_DIRS/EXCLUDE_FILES حذف می‌کند)
  {
    pattern: 'dev/**',
    bucket: 'explicit-exclusion',
    reason: 'اسکریپت‌های dev/*.py همان منطقی هستند که این پکیج جایگزینشان کرده — بخشی از خروجی وردپرس نیستند، ابزار مخزن مبدأ‌اند.',
  },
  {
    pattern: '.dockerignore',
    bucket: 'explicit-exclusion',
    reason: 'پیکربندی deploy مخزن فورک، نه بخشی از هستهٔ وردپرس.',
  },
  {
    pattern: '.gitignore',
    bucket: 'explicit-exclusion',
    reason: 'پیکربندی گیت مخزن فورک، نه بخشی از هستهٔ وردپرس.',
  },
  {
    pattern: 'Dockerfile',
    bucket: 'explicit-exclusion',
    reason: 'پیکربندی deploy مخزن فورک، نه بخشی از هستهٔ وردپرس.',
  },
  {
    pattern: 'compose.yaml',
    bucket: 'explicit-exclusion',
    reason: 'پیکربندی deploy مخزن فورک، نه بخشی از هستهٔ وردپرس.',
  },
  {
    pattern: 'compose.debug.yaml',
    bucket: 'explicit-exclusion',
    reason: 'پیکربندی deploy مخزن فورک، نه بخشی از هستهٔ وردپرس.',
  },

  // --- upstream-fetch: در دانلود خام انگلیسی وجود ندارد ---
  {
    pattern: 'wp-content/languages/**',
    bucket: 'upstream-fetch',
    reason:
      'بستهٔ زبان fa_IR (po/mo/l10n.php) در دانلود خام هستهٔ انگلیسی نیست — باید از downloads.wordpress.org/translation/core/6.9/fa_IR.zip واکشی شود. فایل‌های fa_IR-<hash>.json کش ترجمهٔ رشته‌به‌رشته‌اند که وردپرس در زمان اجرا روی یک نصب زنده می‌سازد، نه چیزی که در بستهٔ ایستا وجود داشته باشد — با یک خط‌لولهٔ استاتیک قابل بازتولید نیستند. به‌عمد به فاز ۲ (services/wp-mirror، سینک زمان‌بندی‌شده) موکول شد؛ wp-l10n طبق معماری بخش ۳ فقط تبدیل است، نه دانلودکننده.',
  },
  {
    pattern: 'wp-content/themes/twentytwentytwo/**',
    bucket: 'upstream-fetch',
    reason:
      'وردپرس از یک نسخه به بعد تم‌های پیش‌فرض قدیمی‌تر را از زیپ رسمی بسته‌بندی‌شده کنار گذاشت (فقط چند تم آخر را نگه می‌دارد) — twentytwentytwo در دانلود wordpress-6.9.zip نیست ولی در ground truth (که قبل از این تغییر نصب شده) هنوز هست. نیاز به گام واکشی جداگانه از مخزن تم‌های وردپرس (فاز ۲).',
  },

  // --- explicit-exclusion: drift نسخهٔ زیرمجموعه‌ای، نامرتبط به بومی‌سازی ---
  {
    pattern: 'wp-includes/SimplePie/src/Core.php',
    bucket: 'explicit-exclusion',
    reason: 'drift جزئی نسخهٔ کتابخانهٔ SimplePie (این دو فایل در تگ ۶.۹.۰ نیستند ولی در سطح پچ SVN بعدی هسته‌اند) — نامرتبط به بومی‌سازی، خارج از دامنهٔ این فاز.',
  },
  {
    pattern: 'wp-includes/SimplePie/src/Decode/HTML/Entities.php',
    bucket: 'explicit-exclusion',
    reason: 'drift جزئی نسخهٔ کتابخانهٔ SimplePie — نامرتبط به بومی‌سازی، خارج از دامنهٔ این فاز.',
  },
  {
    pattern: 'wp-includes/blocks/post-author/editor.css',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعه‌ای بلوک هسته (این فایل‌ها در پچ بعدی هسته اضافه شدند) — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-includes/blocks/post-author/editor.min.css',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعه‌ای بلوک هسته — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-includes/blocks/post-author/editor-rtl.css',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعه‌ای بلوک هسته — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-includes/blocks/post-author/editor-rtl.min.css',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعه‌ای بلوک هسته — نامرتبط به بومی‌سازی.',
  },

  // --- explicit-exclusion: drift نسخهٔ زیرمجموعهٔ تم‌های پیش‌فرض ---
  // فورک تم‌ها را از یک نسخهٔ نقطه‌ای قدیمی‌تر (۶.۸ / نسخهٔ تم پیشین) دارد؛
  // دانلود خام wordpress-6.9.zip نسخهٔ تازه‌تر تم را با خودش می‌آورد. این تفاوت‌ها
  // صرفاً changelog/کامنت/CSS اضافه‌شدهٔ تم‌اند، نه بومی‌سازی.
  {
    pattern: 'wp-content/themes/twentytwentyfive/style.css',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض (فورک نسخهٔ ۱.۳/Tested 6.8 را دارد، دانلود خام نسخهٔ ۱.۴/Tested 6.9 را می‌آورد) — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-content/themes/twentytwentyfive/readme.txt',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض — همان دلیل style.css همین تم.',
  },
  {
    pattern: 'wp-content/themes/twentytwentyfive/functions.php',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض (فقط تغییر متن کامنت بین نسخه‌های تم) — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-content/themes/twentytwentyfive/patterns/banner-cover-big-heading.php',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-content/themes/twentytwentyfour/style.css',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض (فورک نسخهٔ ۱.۳/Tested 6.8 را دارد، دانلود خام نسخهٔ ۱.۴/Tested 6.9 را می‌آورد) — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-content/themes/twentytwentyfour/readme.txt',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض — همان دلیل style.css همین تم.',
  },
  {
    pattern: 'wp-content/themes/twentytwentyfour/functions.php',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض (فقط تغییر متن کامنت بین نسخه‌های تم) — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-content/themes/twentytwentythree/style.css',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض (Tested up to: 6.8 در فورک، 6.9 در دانلود خام) — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-content/themes/twentytwentythree/readme.txt',
    bucket: 'explicit-exclusion',
    reason: 'drift نسخهٔ زیرمجموعهٔ تم پیش‌فرض — همان دلیل style.css همین تم.',
  },

  // --- explicit-exclusion: فایل‌های wp-admin/css/*-rtl.min.css که برخلاف بقیه
  // بدون باگ «حذف font-family:» ساخته شده‌اند ---
  // اکثر .min.css های تغییریافته دقیقاً باگ اسکریپت مبدأ را دارند (تأیید با
  // wp-admin/css/color-picker-rtl.min.css و مشابه) ولی این چهار فایل «font-family:»
  // را حفظ کرده‌اند (بدون فاصلهٔ اضافه) — گویا با ابزار دیگری (مینیفایر واقعی)
  // بازسازی شده‌اند، نه با اسکریپت پایتون مستقیم. رفتار فایل‌به‌فایل ناسازگار است
  // و با یک قاعدهٔ واحد قابل تفکیک نیست.
  {
    pattern: 'wp-admin/css/deprecated-media-rtl.min.css',
    bucket: 'explicit-exclusion',
    reason: 'برخلاف اکثر .min.css های مشابه، «font-family:» را حفظ کرده — احتمالاً با مینیفایر واقعی بازسازی شده، نه اسکریپت پایتون. رفتار ناسازگار، غیرقابل‌تعمیم به یک قاعده.',
  },
  {
    pattern: 'wp-admin/css/install-rtl.min.css',
    bucket: 'explicit-exclusion',
    reason: 'همان دلیل deprecated-media-rtl.min.css.',
  },
  {
    pattern: 'wp-admin/css/l10n-rtl.min.css',
    bucket: 'explicit-exclusion',
    reason: 'همان دلیل deprecated-media-rtl.min.css.',
  },
  {
    pattern: 'wp-admin/css/login-rtl.min.css',
    bucket: 'explicit-exclusion',
    reason: 'همان دلیل deprecated-media-rtl.min.css.',
  },

  // --- explicit-exclusion: خروجی build وبپک/SCSS خودِ وردپرس (wp-includes/css/dist, js/dist) ---
  // این فایل‌ها با ابزار build خودِ هسته (webpack/SCSS برای CSS، browserify/webpack
  // برای JS) تولید می‌شوند. تزریق فونت فارسی برای این‌ها ظاهراً با ویرایش سورس و
  // rebuild انجام شده، نه با اسکریپت regex پس‌پردازش — فرمت خروجی (بدون پیشوند
  // «font-family: »، بدون فاصلهٔ اضافه) با هیچ‌کدام از حالت‌های شناخته‌شدهٔ اسکریپت
  // مطابقت ندارد. بازتولید دقیق بدون اجرای واقعی زنجیرهٔ build وردپرس ممکن نیست —
  // خارج از دامنهٔ فاز ۱.
  { pattern: 'wp-includes/css/dist/admin-ui/style-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/admin-ui/style-rtl.min.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — همان دلیل نسخهٔ غیرمینیفای.' },
  { pattern: 'wp-includes/css/dist/block-editor/content-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/block-editor/style-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/block-library/editor-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/block-library/theme-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/components/style-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/edit-post/style-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/edit-site/style-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/edit-widgets/style-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/editor/style-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  { pattern: 'wp-includes/css/dist/widgets/style-rtl.css', bucket: 'explicit-exclusion', reason: 'خروجی build وبپک/SCSS هسته — فرمت‌بندی فونت فارسی با اسکریپت regex قابل بازتولید نیست.' },
  {
    pattern: 'wp-includes/js/dist/block-editor.js',
    bucket: 'explicit-exclusion',
    reason: 'drift باندل وبپک (ترتیب ماژول‌های postcss-prefix-selector) — نامرتبط به بومی‌سازی، ناشی از تفاوت نسخهٔ toolchain build، نه محتوا.',
  },
  {
    pattern: 'wp-includes/js/dist/block-library.js',
    bucket: 'explicit-exclusion',
    reason: 'تغییر نام دستی یک شناسهٔ JS (isFromWordPress→isFromPayamChin) داخل باندل مینیفای‌شده — یک ویرایش موردی درون فایل build است؛ گسترش قاعدهٔ برندسازی به بدون مرز کلمه ریسک تطبیق‌های ناخواسته در جاهای دیگر را دارد و ارزشش را ندارد برای یک شناسهٔ تک در یک فایل build.',
  },
  {
    pattern: 'wp-includes/js/dist/blocks.js',
    bucket: 'explicit-exclusion',
    reason: 'drift باندل وبپک (نسخهٔ کتابخانهٔ showdown و ترتیب ماژول‌ها) — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-includes/js/dist/router.js',
    bucket: 'explicit-exclusion',
    reason: 'drift باندل وبپک (کد کتابخانهٔ history/router) — نامرتبط به بومی‌سازی.',
  },
  {
    pattern: 'wp-includes/js/dist/vendor/react-jsx-runtime.js',
    bucket: 'explicit-exclusion',
    reason: 'drift باندل وبپک (نسخهٔ react vendor چانک) — نامرتبط به بومی‌سازی.',
  },
]
