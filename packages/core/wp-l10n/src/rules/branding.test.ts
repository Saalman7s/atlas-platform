import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import { brandingDomainRule, brandingEnRule, brandingFaRule } from './branding'

describe('brandingDomainRule', () => {
  it('خانواده‌ی دامنه‌ی wordpress.org را با حفظ زیردامنه جایگزین می‌کند', () => {
    const src = makeFixtureTree({
      'wp-admin/about.php': [
        `'https://wordpress.org/documentation/wordpress-version/version-%s/'`,
        `'https://learn.wordpress.org/'`,
        `'https://make.wordpress.org/core/wordpress-%s-field-guide/'`,
      ].join('\n'),
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [brandingDomainRule] })
      const content = readFileSync(join(out, 'wp-admin/about.php'), 'utf-8')
      expect(content).toContain('https://payamchin.ir/documentation/wordpress-version/version-%s/')
      expect(content).toContain('https://learn.payamchin.ir/')
      expect(content).toContain('https://make.payamchin.ir/core/wordpress-%s-field-guide/')
      // مسیر URL (wordpress-%s-field-guide) نباید دست بخورد — فقط دامنه
      expect(content).toContain('wordpress-%s-field-guide')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})

describe('brandingEnRule', () => {
  it('فقط واژه‌ی دقیق WordPress را جایگزین می‌کند، نه wordpress کوچک را', () => {
    const src = makeFixtureTree({
      'wp-admin/about.php': `/**\n * @package WordPress\n */\n// wordpress-6.9-field-guide stays lowercase\n`,
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [brandingEnRule] })
      const content = readFileSync(join(out, 'wp-admin/about.php'), 'utf-8')
      expect(content).toContain('@package PayamChin')
      expect(content).toContain('wordpress-6.9-field-guide')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})

describe('brandingFaRule', () => {
  it('وردپرس را در فایل ترجمه با پیامچین جایگزین می‌کند و آرتیفکت «فارسی» زائد را پاک می‌کند', () => {
    const src = makeFixtureTree({
      'wp-content/languages/fa_IR.po': [
        `msgid "Learn WordPress"`,
        `msgstr "یادگیری وردپرس"`,
        ``,
        `msgid "Welcome to WordPress!"`,
        `msgstr "به وردپرس فارسی خوش آمدید!"`,
      ].join('\n'),
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [brandingFaRule] })
      const content = readFileSync(join(out, 'wp-content/languages/fa_IR.po'), 'utf-8')
      expect(content).toContain('یادگیری پیامچین')
      expect(content).toContain('به پیامچین خوش آمدید!')
      expect(content).not.toContain('پیامچین فارسی')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('فایل‌های خارج از wp-content/languages را دست نمی‌زند', () => {
    const src = makeFixtureTree({ 'wp-includes/random.php': `// وردپرس\n` })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [brandingFaRule] })
      expect(result.changedFiles).toEqual([])
      const content = readFileSync(join(out, 'wp-includes/random.php'), 'utf-8')
      expect(content).toContain('وردپرس')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})
