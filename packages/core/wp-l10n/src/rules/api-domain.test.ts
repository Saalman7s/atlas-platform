import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import { apiDomainRule } from './api-domain'

describe('apiDomainRule', () => {
  it('api.wordpress.org را با apiHost پارامتری جایگزین می‌کند', () => {
    const src = makeFixtureTree({
      'wp-includes/update.php': `$url = 'http://api.wordpress.org/core/version-check/1.7/';\n`,
    })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [apiDomainRule] })
      expect(result.changedFiles).toEqual(['wp-includes/update.php'])
      const content = readFileSync(join(out, 'wp-includes/update.php'), 'utf-8')
      expect(content).toContain('http://api.payamchin.ir/core/version-check/1.7/')
      expect(content).not.toContain('wordpress.org')
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('روی api.WordPress.org (حروف بزرگ) هم کار می‌کند (case-insensitive طبق اسکریپت مبدأ)', () => {
    const src = makeFixtureTree({ 'a.php': `'API.WORDPRESS.ORG'\n` })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [apiDomainRule] })
      const content = readFileSync(join(out, 'a.php'), 'utf-8')
      expect(content).toContain('api.payamchin.ir')
      expect(result.changedFiles).toEqual(['a.php'])
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})
