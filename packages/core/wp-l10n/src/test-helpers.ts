import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

export function makeFixtureTree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'wp-l10n-'))
  for (const [relPath, content] of Object.entries(files)) {
    const full = join(root, relPath)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, content, 'utf-8')
  }
  return root
}

export function cleanupDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true })
}
