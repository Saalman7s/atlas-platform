import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from './test-helpers'
import { transformTree } from './transform'
import { allRules } from './rules'

describe('transformTree', () => {
  it('روی درخت کپی‌شده کار می‌کند، منبع را دست‌نخورده می‌گذارد', () => {
    const src = makeFixtureTree({ 'wp-admin/about.php': `@package WordPress\n` })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out })
      const srcContent = readFileSync(join(src, 'wp-admin/about.php'), 'utf-8')
      expect(srcContent).toContain('WordPress')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('outputDir برابر sourceDir را رد می‌کند', () => {
    const src = makeFixtureTree({ 'a.php': 'x' })
    try {
      expect(() => transformTree({ sourceDir: src, outputDir: src })).toThrow()
    } finally {
      cleanupDir(src)
    }
  })

  it('فهرست فایل‌های تغییریافته را برمی‌گرداند', () => {
    const src = makeFixtureTree({
      'wp-admin/about.php': `@package WordPress\n`,
      'wp-admin/unrelated.txt': `nothing to change here\n`,
    })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out })
      expect(result.changedFiles).toContain('wp-admin/about.php')
      expect(result.changedFiles).not.toContain('wp-admin/unrelated.txt')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('idempotent است — اجرای دوباره روی خروجی چیزی عوض نمی‌کند', () => {
    const src = makeFixtureTree({
      'wp-admin/about.php': [
        `/** @package WordPress */`,
        `// 'https://s.w.org/images/x.webp'`,
        `// 'https://api.wordpress.org/core/version-check/'`,
        `// 'https://learn.wordpress.org/'`,
      ].join('\n'),
      'wp-includes/css/admin-bar-rtl.css': `.a { font-family: Tahoma, sans-serif; }\n`,
      'wp-admin/includes/schema.php': `'date_format' => __( 'F j, Y' ), 'show_avatars' => '1',\n`,
      'wp-content/languages/fa_IR.po': `msgstr "به وردپرس فارسی خوش آمدید!"\n`,
    })
    const firstPass = `${src}-out1`
    const secondPass = `${src}-out2`
    try {
      const first = transformTree({ sourceDir: src, outputDir: firstPass, rules: allRules })
      expect(first.changedFiles.length).toBeGreaterThan(0)

      const second = transformTree({ sourceDir: firstPass, outputDir: secondPass, rules: allRules })
      expect(second.changedFiles).toEqual([])
    } finally {
      cleanupDir(src)
      cleanupDir(firstPass)
      cleanupDir(secondPass)
    }
  })
})
