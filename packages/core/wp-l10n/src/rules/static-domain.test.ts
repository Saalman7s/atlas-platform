import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import { staticDomainRule } from './static-domain'

describe('staticDomainRule', () => {
  it('s.w.org را با staticHost پارامتری جایگزین می‌کند', () => {
    const src = makeFixtureTree({
      'wp-admin/about.php': `<img src="https://s.w.org/images/core/6.9/01-notes.webp" />\n`,
    })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [staticDomainRule] })
      const content = readFileSync(join(out, 'wp-admin/about.php'), 'utf-8')
      expect(content).toContain('https://s.payamchin.ir/images/core/6.9/01-notes.webp')
      expect(result.changedFiles).toEqual(['wp-admin/about.php'])
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})
