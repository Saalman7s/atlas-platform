import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import { persianFontRtlRule } from './persian-font'

describe('persianFontRtlRule', () => {
  it('وقتی خواهر -rtl وجود دارد، فقط نسخه‌ی -rtl فونت فارسی می‌گیرد', () => {
    const src = makeFixtureTree({
      'wp-includes/css/admin-bar.css': `.a { font-family: Tahoma, sans-serif; }\n`,
      'wp-includes/css/admin-bar-rtl.css': `.a { font-family: Tahoma, sans-serif; }\n`,
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [persianFontRtlRule] })
      const plain = readFileSync(join(out, 'wp-includes/css/admin-bar.css'), 'utf-8')
      const rtl = readFileSync(join(out, 'wp-includes/css/admin-bar-rtl.css'), 'utf-8')
      expect(plain).toContain('font-family: Tahoma, sans-serif')
      expect(plain).not.toContain('Vazirmatn')
      expect(rtl).toContain('font-family: Vazirmatn, Tahoma, sans-serif')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('در min.css جداکننده بدون فاصله است و «font-family:» عیناً طبق اسکریپت مبدأ حذف می‌شود', () => {
    // این رفتار یک باگ در dev/font-replacement/perisan-font.py مبدأ است (برای is_min
    // جایگزین کل match می‌شود، نه فقط مقدار) — ولی ground truth دقیقاً همین را دارد
    // (تأیید شد با wp-admin/css/color-picker-rtl.min.css) و معیار قبولی «دیف صفر» است.
    const src = makeFixtureTree({
      'wp-includes/css/admin-bar.min.css': `.a{font-family:Arial}\n`,
      'wp-includes/css/admin-bar-rtl.min.css': `.a{font-family:Arial}\n`,
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [persianFontRtlRule] })
      const rtl = readFileSync(join(out, 'wp-includes/css/admin-bar-rtl.min.css'), 'utf-8')
      expect(rtl).toContain('.a{Yekan,Arial}')
      expect(rtl).not.toContain('font-family')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('مقدار Menlo بدون فاصله جایگزین می‌شود (تایپوی اسکریپت مبدأ، در هر دو حالت)', () => {
    const src = makeFixtureTree({
      'wp-includes/blocks/code/theme.css': `.wp-block-code{font-family:Menlo,Consolas,monaco,monospace}\n`,
      'wp-includes/blocks/code/theme-rtl.css': `.wp-block-code{font-family:Menlo,Consolas,monaco,monospace}\n`,
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [persianFontRtlRule] })
      const rtl = readFileSync(join(out, 'wp-includes/blocks/code/theme-rtl.css'), 'utf-8')
      expect(rtl).toContain('font-family: Vazirmatn,Menlo,Consolas,monaco,monospace')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('فایل PHP بدون خواهر -rtl در همان پوشه، بدون قید پردازش می‌شود', () => {
    const src = makeFixtureTree({
      'wp-includes/functions.php': `echo 'body { font-family: Tahoma, Arial; }';\n`,
    })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [persianFontRtlRule] })
      const content = readFileSync(join(out, 'wp-includes/functions.php'), 'utf-8')
      expect(content).toContain('font-family: Vazirmatn, Tahoma, Arial')
      expect(result.changedFiles).toEqual(['wp-includes/functions.php'])
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})
