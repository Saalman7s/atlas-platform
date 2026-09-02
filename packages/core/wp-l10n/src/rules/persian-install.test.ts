import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from '../test-helpers'
import { transformTree } from '../transform'
import { persianInstallSettingsRule } from './persian-install'

describe('persianInstallSettingsRule', () => {
  it('قالب تاریخ/ساعت و آواتار پیش‌فرض را در schema.php تغییر می‌دهد', () => {
    const src = makeFixtureTree({
      'wp-admin/includes/schema.php': [
        `		'date_format'                     => __( 'F j, Y' ),`,
        `		'time_format'                     => __( 'g:i a' ),`,
        `		'links_updated_date_format'       => __( 'F j, Y g:i a' ),`,
        `		'show_avatars'                    => '1',`,
      ].join('\n'),
    })
    const out = `${src}-out`
    try {
      transformTree({ sourceDir: src, outputDir: out, rules: [persianInstallSettingsRule] })
      const content = readFileSync(join(out, 'wp-admin/includes/schema.php'), 'utf-8')
      expect(content).toContain(`'date_format'                     => __( 'Y/m/d' ),`)
      expect(content).toContain(`'time_format'                     => __( 'H:i' ),`)
      expect(content).toContain(`'links_updated_date_format'       => __( 'Y/m/d H:i' ),`)
      expect(content).toContain(`'show_avatars'                    => '0',`)
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })

  it('فایل‌های دیگر را دست نمی‌زند، حتی اگر همان مقدار را داشته باشند', () => {
    const src = makeFixtureTree({
      'wp-admin/other.php': `'date_format' => __( 'F j, Y' ),\n`,
    })
    const out = `${src}-out`
    try {
      const result = transformTree({ sourceDir: src, outputDir: out, rules: [persianInstallSettingsRule] })
      expect(result.changedFiles).toEqual([])
    } finally {
      cleanupDir(src)
      cleanupDir(out)
    }
  })
})
