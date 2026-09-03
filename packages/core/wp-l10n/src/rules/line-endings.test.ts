import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import { lineEndingNormalizationRule } from './line-endings'

describe('lineEndingNormalizationRule', () => {
  it('CRLF را در wp-config-sample.php به LF نرمال می‌کند', () => {
    const src = makeFixtureTree({ 'wp-config-sample.php': '<?php\r\n/** config */\r\n' })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [lineEndingNormalizationRule] })
      const content = readFileSync(join(out, 'wp-config-sample.php'), 'utf-8')
      expect(content).not.toContain('\r')
      expect(content).toBe('<?php\n/** config */\n')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('فایل‌های دیگر را دست‌نخورده می‌گذارد', () => {
    const src = makeFixtureTree({ 'wp-config.php': '<?php\r\n// not the sample\r\n' })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [lineEndingNormalizationRule] })
      expect(result.changedFiles).toEqual([])
      expect(readFileSync(join(out, 'wp-config.php'), 'utf-8')).toContain('\r\n')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})
