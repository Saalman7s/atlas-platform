import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cleanupDir, makeFixtureTree } from './test-helpers'
import { packageTree } from './package'

describe('packageTree', () => {
  it('zip می‌سازد و پوشه‌ها/فایل‌های مستثنی را کنار می‌گذارد', async () => {
    const src = makeFixtureTree({
      'index.php': '<?php // ok',
      'wp-config.php': '<?php // secrets',
      '.env': 'SECRET=1',
      'node_modules/pkg/index.js': 'noop',
      'wp-content/uploads/photo.jpg': 'binary',
      'wp-content/plugins/hello.php': '<?php // plugin',
    })
    const zipPath = join(src, '..', `${Date.now()}.zip`)
    try {
      const result = await packageTree({ sourceDir: src, outputZipPath: zipPath })
      expect(existsSync(zipPath)).toBe(true)
      // فقط index.php و wp-content/plugins/hello.php باقی می‌مانند
      expect(result.fileCount).toBe(2)
    } finally {
      cleanupDir(src)
      if (existsSync(zipPath)) cleanupDir(zipPath)
    }
  })
})
