import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import { removeAkismetRule } from './remove-akismet'

describe('removeAkismetRule', () => {
  it('کل پوشه‌ی Akismet را حذف و بقیه‌ی افزونه‌ها را دست‌نخورده می‌گذارد', () => {
    const src = makeFixtureTree({
      'wp-content/plugins/akismet/akismet.php': '<?php\n',
      'wp-content/plugins/akismet/_inc/akismet.js': '// js\n',
      'wp-content/plugins/hello.php': '<?php\n',
    })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [removeAkismetRule] })
      expect(existsSync(join(out, 'wp-content/plugins/akismet/akismet.php'))).toBe(false)
      expect(existsSync(join(out, 'wp-content/plugins/akismet/_inc/akismet.js'))).toBe(false)
      expect(existsSync(join(out, 'wp-content/plugins/hello.php'))).toBe(true)
      expect(result.changedFiles).toContain('wp-content/plugins/akismet/akismet.php')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('idempotent است — اگر Akismet از قبل نباشد، کاری انجام نمی‌شود', () => {
    const src = makeFixtureTree({ 'wp-content/plugins/hello.php': '<?php\n' })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [removeAkismetRule] })
      expect(result.changedFiles).toEqual([])
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})
