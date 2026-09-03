import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import { vazirmatnScriptLoaderRule, vazirmatnFontAssetsRule } from './structural-vazirmatn'

const SCRIPT_LOADER_FIXTURE = [
  "\t\$styles->add( 'wp-admin', false, array( 'dashicons', 'common', 'forms', 'admin-menu', 'dashboard', 'list-tables', 'edit', 'revisions', 'media', 'themes', 'about', 'nav-menus', 'widgets', 'site-icon', 'l10n' ) );",
  '',
  "\t\$styles->add( 'login', \"/wp-admin/css/login\$suffix.css\", array( 'dashicons', 'buttons', 'forms', 'l10n' ) );",
  "\t\$styles->add( 'install', \"/wp-admin/css/install\$suffix.css\", array( 'dashicons', 'buttons', 'forms', 'l10n' ) );",
  '',
  "\t// Common dependencies.",
  "\t\$styles->add( 'buttons', \"/wp-includes/css/buttons\$suffix.css\" );",
  "\t\$styles->add( 'dashicons', \"/wp-includes/css/dashicons\$suffix.css\" );",
  '',
  "\t// Includes CSS.",
  "\t\$styles->add( 'admin-bar', \"/wp-includes/css/admin-bar\$suffix.css\", array( 'dashicons' ) );",
].join('\n')

describe('vazirmatnScriptLoaderRule', () => {
  it('سه پیش‌افزودن آرایه و یک بلوک ثبت جدید را اعمال می‌کند', () => {
    const src = makeFixtureTree({ 'wp-includes/script-loader.php': SCRIPT_LOADER_FIXTURE })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [vazirmatnScriptLoaderRule] })
      const content = readFileSync(join(out, 'wp-includes/script-loader.php'), 'utf-8')
      expect(content).toContain("array( 'vazirmatn','dashicons', 'common'")
      expect(content).toContain("'login', \"/wp-admin/css/login$suffix.css\", array( 'vazirmatn', 'dashicons', 'buttons', 'forms', 'l10n' )")
      expect(content).toContain("'install', \"/wp-admin/css/install$suffix.css\", array( 'vazirmatn', 'dashicons', 'buttons', 'forms', 'l10n' )")
      expect(content).toContain('// Payamchin fonts')
      expect(content).toContain("\$styles->add( 'vazirmatn', \"/wp-includes/css/dist/payamchin/payamchin-fonts\$suffix.css\" );")
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('idempotent است — اجرای دوباره روی خروجی چیزی عوض نمی‌کند', () => {
    const src = makeFixtureTree({ 'wp-includes/script-loader.php': SCRIPT_LOADER_FIXTURE })
    const out1 = `${src}-out1`
    const out2 = `${src}-out2`
    try {
      const first = transformTree({ sourceDir: src, outputDir: out1, rules: [vazirmatnScriptLoaderRule] })
      expect(first.changedFiles.length).toBeGreaterThan(0)

      const second = transformTree({ sourceDir: out1, outputDir: out2, rules: [vazirmatnScriptLoaderRule] })
      expect(second.changedFiles).toEqual([])

      // محتوای پاس دوم باید عیناً با پاس اول یکسان بماند (اجرای دوباره چیزی اضافه نمی‌کند)
      expect(readFileSync(join(out2, 'wp-includes/script-loader.php'), 'utf-8')).toEqual(
        readFileSync(join(out1, 'wp-includes/script-loader.php'), 'utf-8'),
      )
    } finally {
      cleanupDir(src)
      cleanupDir(out1)
      cleanupDir(out2)
    }
  })

  it('اگر لنگر پیدا نشود (ساختار بالادست تغییر کرده)، با صدای بلند خطا می‌دهد', () => {
    const src = makeFixtureTree({
      'wp-includes/script-loader.php': "\$styles->add( 'wp-admin', false, array( 'totally-different-deps' ) );\n",
    })
    const out = `${src}-out`
    try {
      expect(() => transformTree({ sourceDir: src, outputDir: out, rules: [vazirmatnScriptLoaderRule] })).toThrow(/لنگر پیدا نشد/)
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('اگر تعداد رخداد لنگر با انتظار فرق کند، خطا می‌دهد', () => {
    // edit اول (wp-admin-deps) را با یک anchor معتبر جدا راضی می‌کنیم تا پردازش به
    // edit دوم برسد؛ آن‌جا فقط یک‌بار "array( 'dashicons', 'buttons', 'forms', 'l10n' )"
    // هست، درحالی‌که انتظار ۲ رخداد (login+install) می‌رود.
    const src = makeFixtureTree({
      'wp-includes/script-loader.php': [
        "\$styles->add( 'wp-admin', false, array( 'dashicons', 'common', 'forms', 'admin-menu', 'dashboard', 'list-tables', 'edit', 'revisions', 'media', 'themes', 'about', 'nav-menus', 'widgets', 'site-icon', 'l10n' ) );",
        "\$styles->add( 'login', \"x\", array( 'dashicons', 'buttons', 'forms', 'l10n' ) );",
      ].join('\n'),
    })
    const out = `${src}-out`
    try {
      expect(() => transformTree({ sourceDir: src, outputDir: out, rules: [vazirmatnScriptLoaderRule] })).toThrow(/تعداد رخداد لنگر/)
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})

describe('vazirmatnFontAssetsRule', () => {
  it('فونت‌های وزیرمتن/یکان و CSS ثبت‌شان را به خروجی اضافه می‌کند', () => {
    const src = makeFixtureTree({ 'index.php': '<?php\n' })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [vazirmatnFontAssetsRule] })
      expect(readFileSync(join(out, 'wp-includes/css/dist/payamchin/payamchin-fonts.css'), 'utf-8')).toContain('Vazirmatn')
      expect(() => readFileSync(join(out, 'wp-includes/fonts/vazirmatn/Vazirmatn-Regular.woff2'))).not.toThrow()
      expect(() => readFileSync(join(out, 'wp-includes/fonts/yekan/Yekan.woff2'))).not.toThrow()
      expect(result.changedFiles).toContain('wp-includes/css/dist/payamchin/payamchin-fonts.css')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('idempotent است — پاس دوم چیزی را دوباره اضافه‌شده گزارش نمی‌کند', () => {
    const src = makeFixtureTree({ 'index.php': '<?php\n' })
    const out1 = `${src}-out1`
    const out2 = `${src}-out2`
    try {
      transformTree({ sourceDir: src, outputDir: out1, rules: [vazirmatnFontAssetsRule] })
      const second = transformTree({ sourceDir: out1, outputDir: out2, rules: [vazirmatnFontAssetsRule] })
      expect(second.changedFiles).toEqual([])
    } finally {
      cleanupDir(src)
      cleanupDir(out1)
      cleanupDir(out2)
    }
  })
})
