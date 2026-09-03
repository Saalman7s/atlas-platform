import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import {
  l10nFaLanguageDropdownRule,
  siteHealthFakePluginDomainRule,
  fileSignedHostsDuplicateRule,
  helloDollyRemoveTextDomainRule,
} from './structural-misc'
import { apiDomainRule } from './api-domain'
import { staticDomainRule } from './static-domain'
import { brandingRules } from './branding'

const L10N_FIXTURE = [
  "\tif ( \$parsed_args['show_option_en_us'] ) {",
  "\t\t\$value       = ( \$parsed_args['explicit_option_en_us'] ) ? 'en_US' : '';",
  "\t\t\$structure[] = sprintf(",
  "\t\t\t'<option value=\"%s\" lang=\"en\" data-installed=\"1\"%s>English (United States)</option>',",
  "\t\t\tesc_attr( \$value ),",
  "\t\t\tselected( '', \$parsed_args['selected'], false )",
  '\t\t);',
  '\t}',
  '',
  '\t// List installed languages.',
  '\tforeach ( $languages as $language ) {',
  '\t\t$structure[] = sprintf(',
  '\t\t\t\'<option value="%s" lang="%s"%s data-installed="1">%s</option>\',',
  "\t\t\tesc_attr( \$language['language'] ),",
  "\t\t\tesc_attr( \$language['lang'] ),",
  "\t\t\tselected( \$language['language'], \$parsed_args['selected'], false ),",
  "\t\t\tesc_html( \$language['native_name'] )",
  '\t\t);',
  '\t}',
].join('\n')

describe('l10nFaLanguageDropdownRule', () => {
  it('بلوک foreach را بازچینی و شاخه‌ی fa_IR را اضافه می‌کند', () => {
    const src = makeFixtureTree({ 'wp-includes/l10n.php': L10N_FIXTURE })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [l10nFaLanguageDropdownRule] })
      const content = readFileSync(join(out, 'wp-includes/l10n.php'), 'utf-8')
      expect(content).toContain('if($language[\'language\']=="fa_IR"){')
      expect(content).toContain('فارسی (جمهوری اسلامی ایران 🇮🇷 )')
      // foreach باید قبل از show_option_en_us بیاید (بازچینی)
      expect(content.indexOf('foreach ( $languages')).toBeLessThan(content.indexOf("show_option_en_us"))
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('idempotent است', () => {
    const src = makeFixtureTree({ 'wp-includes/l10n.php': L10N_FIXTURE })
    const out1 = `${src}-out1`
    const out2 = `${src}-out2`
    try {
      transformTree({ sourceDir: src, outputDir: out1, rules: [l10nFaLanguageDropdownRule] })
      const second = transformTree({ sourceDir: out1, outputDir: out2, rules: [l10nFaLanguageDropdownRule] })
      expect(second.changedFiles).toEqual([])
    } finally {
      cleanupDir(src)
      cleanupDir(out1)
      cleanupDir(out2)
    }
  })
})

describe('siteHealthFakePluginDomainRule', () => {
  it('دامنه‌ی w.org در مثال placeholder را با دامنه‌ی برند جایگزین می‌کند', () => {
    const src = makeFixtureTree({
      'wp-admin/includes/class-wp-site-health.php': "\t\t\t'id'            => 'w.org/plugins/a-fake-plugin',\n",
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [siteHealthFakePluginDomainRule] })
      const content = readFileSync(join(out, 'wp-admin/includes/class-wp-site-health.php'), 'utf-8')
      expect(content).toContain("'id'            => 'payamchin.ir/plugins/a-fake-plugin',")
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})

describe('fileSignedHostsDuplicateRule', () => {
  it('بعد از قواعد regex دامنه، یک ورودی تکراری به آرایه اضافه می‌کند', () => {
    const src = makeFixtureTree({
      'wp-admin/includes/file.php':
        "\t\t\$signed_hostnames = apply_filters( 'wp_signature_hosts', array( 'wordpress.org', 'downloads.wordpress.org', 's.w.org' ) );\n",
    })
    const out = `${src}-out`
    try {
      transformTree({
        sourceDir: src,
        outputDir: out,
        rules: [apiDomainRule, staticDomainRule, ...brandingRules, fileSignedHostsDuplicateRule],
      })
      const content = readFileSync(join(out, 'wp-admin/includes/file.php'), 'utf-8')
      expect(content).toContain("array( 'payamchin.ir', 'downloads.payamchin.ir', 's.payamchin.ir' ,'payamchin.ir')")
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})

describe('helloDollyRemoveTextDomainRule', () => {
  it('خط Text Domain را از هدر پلاگین حذف می‌کند', () => {
    const src = makeFixtureTree({
      'wp-content/plugins/hello.php': ['/*', 'Plugin Name: Hello Dolly', 'Author URI: http://ma.tt/', 'Text Domain: hello-dolly', '*/', ''].join('\n'),
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [helloDollyRemoveTextDomainRule] })
      const content = readFileSync(join(out, 'wp-content/plugins/hello.php'), 'utf-8')
      expect(content).not.toContain('Text Domain')
      expect(content).toContain('Author URI: http://ma.tt/\n*/')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})
