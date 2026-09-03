import type { StructuralRule } from './types'

// منبع: مقایسه‌ی مستقیم wp-includes/l10n.php در ground truth با درخت خام ۶.۹.
// این یک درج ساده نیست: بلوک foreach زبان‌های نصب‌شده به بالاتر منتقل شده (قبل
// از بلوک show_option_en_us، نه بعدش) و به آن یک شاخه‌ی if/else برای fa_IR
// اضافه شده که برچسب «فارسی» را دستی نمایش می‌دهد. دست‌نویس است، نه اسکریپتی —
// به همین دلیل قاعده‌ی structural لازم است، نه regex.
export const l10nFaLanguageDropdownRule: StructuralRule = {
  id: 'l10n-fa-ir-language-dropdown',
  category: 'structural',
  description: 'بلوک foreach زبان‌های نصب‌شده در wp_dropdown_languages بازچینی و شاخه‌ی fa_IR برای برچسب «فارسی» اضافه می‌شود',
  files: ['wp-includes/l10n.php'],
  strategy: 'structural',
  edits: () => [
    {
      id: 'fa-ir-dropdown-reorder',
      anchor:
        "\tif ( $parsed_args['show_option_en_us'] ) {\n\t\t$value       = ( $parsed_args['explicit_option_en_us'] ) ? 'en_US' : '';\n\t\t$structure[] = sprintf(\n\t\t\t'<option value=\"%s\" lang=\"en\" data-installed=\"1\"%s>English (United States)</option>',\n\t\t\tesc_attr( $value ),\n\t\t\tselected( '', $parsed_args['selected'], false )\n\t\t);\n\t}\n\n\t// List installed languages.\n\tforeach ( $languages as $language ) {\n\t\t$structure[] = sprintf(\n\t\t\t'<option value=\"%s\" lang=\"%s\"%s data-installed=\"1\">%s</option>',\n\t\t\tesc_attr( $language['language'] ),\n\t\t\tesc_attr( $language['lang'] ),\n\t\t\tselected( $language['language'], $parsed_args['selected'], false ),\n\t\t\tesc_html( $language['native_name'] )\n\t\t);\n\t}",
      replacement:
        "\t// List installed languages.\n\tforeach ( $languages as $language ) {\n\t\tif($language['language']==\"fa_IR\"){\n\t\t\t$structure[] = sprintf(\n\t\t\t\t'<option value=\"%s\" lang=\"%s\"%s data-installed=\"1\">فارسی (جمهوری اسلامی ایران 🇮🇷 )</option>',\n\t\t\t\tesc_attr( $language['language'] ),\n\t\t\t\tesc_attr( $language['lang'] ),\n\t\t\t\tselected( $language['language'], $parsed_args['selected'], false )\n\t\t\t);\n\t\t}\n\n\t\telse{\n\t\t\t$structure[] = sprintf(\n\t\t\t\t'<option value=\"%s\" lang=\"%s\"%s data-installed=\"1\">%s</option>',\n\t\t\t\tesc_attr( $language['language'] ),\n\t\t\t\tesc_attr( $language['lang'] ),\n\t\t\t\tselected( $language['language'], $parsed_args['selected'], false ),\n\t\t\t\tesc_html( $language['native_name'] )\n\t\t\t);\n\t\t}\n\t}\n\n\tif ( $parsed_args['show_option_en_us'] ) {\n\t\t$value       = ( $parsed_args['explicit_option_en_us'] ) ? 'en_US' : '';\n\t\t$structure[] = sprintf(\n\t\t\t'<option value=\"%s\" lang=\"en\" data-installed=\"1\"%s>English (United States)</option>',\n\t\t\tesc_attr( $value ),\n\t\t\tselected( '', $parsed_args['selected'], false )\n\t\t);\n\t}\n",
      alreadyApplied: "if($language['language']==\"fa_IR\"){",
      occurrences: 1,
    },
  ],
}

// منبع: مقایسه‌ی مستقیم wp-admin/includes/class-wp-site-health.php. رشته‌ی نمونه‌ی
// «a-fake-plugin» (مقدار placeholder برای مستندسازی، نه یک پلاگین واقعی) دستی
// عوض شده — این رشته‌ی خاص «w.org» است، نه «wordpress.org» یا «s.w.org»، پس با
// هیچ‌کدام از قواعد regex موجود (api-domain, static-domain, branding-domain)
// تطبیق نمی‌خورد. سایر رخدادهای «w.org» در همین فایل و فایل‌های دیگر (کامنت‌های
// مستندسازی) دست‌نخورده باقی می‌مانند — تأیید شد که این تنها رخداد تغییریافته
// در کل درخت است.
export const siteHealthFakePluginDomainRule: StructuralRule = {
  id: 'site-health-fake-plugin-domain',
  category: 'structural',
  description: 'دامنه‌ی نمونه‌ی w.org در آرگومان مثال get_site_health_test_result با دامنه‌ی برند جایگزین می‌شود',
  files: ['wp-admin/includes/class-wp-site-health.php'],
  strategy: 'structural',
  edits: (params) => [
    {
      id: 'fake-plugin-domain',
      anchor: "\t\t\t'id'            => 'w.org/plugins/a-fake-plugin',",
      replacement: `\t\t\t'id'            => '${params.brandDomain}/plugins/a-fake-plugin',`,
      alreadyApplied: `'id'            => '${params.brandDomain}/plugins/a-fake-plugin'`,
      occurrences: 1,
    },
  ],
}

// منبع: مقایسه‌ی مستقیم wp-admin/includes/file.php. آرایه‌ی $signed_hostnames
// بعد از اجرای قواعد regex (api-domain/static-domain/branding-domain) به‌صورت
// `array( 'payamchin.ir', 'downloads.payamchin.ir', 's.payamchin.ir' )` درمی‌آید؛
// ground truth یک ورودی چهارم دستی (تکراری) با فاصله‌گذاری نامنظم اضافه کرده:
// `,'payamchin.ir')` — بدون فاصله بعد از کاما، بدون فاصله قبل از پرانتز. این
// لنگر باید *بعد* از قواعد regex اجرا شود، پس روی متن پس از تبدیل دامنه کار
// می‌کند، نه متن خام.
export const fileSignedHostsDuplicateRule: StructuralRule = {
  id: 'file-signed-hosts-duplicate',
  category: 'structural',
  description: 'یک ورودی تکراری دستی به آرایه‌ی $signed_hostnames در wp-admin/includes/file.php اضافه می‌شود',
  files: ['wp-admin/includes/file.php'],
  strategy: 'structural',
  edits: (params) => [
    {
      id: 'duplicate-brand-domain-entry',
      anchor: `array( '${params.brandDomain}', 'downloads.${params.brandDomain}', '${params.staticHost}' )`,
      replacement: `array( '${params.brandDomain}', 'downloads.${params.brandDomain}', '${params.staticHost}' ,'${params.brandDomain}')`,
      alreadyApplied: `'${params.staticHost}' ,'${params.brandDomain}')`,
      occurrences: 1,
    },
  ],
}

// منبع: مقایسه‌ی مستقیم wp-content/plugins/hello.php. خط «Text Domain: hello-dolly»
// از هدر پلاگین دستی حذف شده (احتمالاً چون این پلاگین دیگر ترجمه‌ی جداگانه
// نمی‌گیرد). حذف خط، نه جایگزینی — idempotent چون بعد از حذف، anchor دیگر در
// متن پیدا نمی‌شود (alreadyApplied = replacement).
export const helloDollyRemoveTextDomainRule: StructuralRule = {
  id: 'hello-dolly-remove-text-domain',
  category: 'structural',
  description: 'خط Text Domain از هدر افزونه‌ی hello.php حذف می‌شود',
  files: ['wp-content/plugins/hello.php'],
  strategy: 'structural',
  edits: () => [
    {
      id: 'remove-text-domain-header',
      anchor: 'Author URI: http://ma.tt/\nText Domain: hello-dolly\n*/',
      replacement: 'Author URI: http://ma.tt/\n*/',
      alreadyApplied: 'Author URI: http://ma.tt/\n*/',
      occurrences: 1,
    },
  ],
}
