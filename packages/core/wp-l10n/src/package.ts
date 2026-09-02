import { createWriteStream, existsSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import archiver from 'archiver'

// منبع: dev/export-zip.py — همان دو فهرست EXCLUDE_DIRS/EXCLUDE_FILES، پورت‌شده.
export const EXCLUDE_DIRS = new Set(['.git', '.idea', 'node_modules', 'vendor', 'wp-content/cache', 'wp-content/uploads', 'dev'])

export const EXCLUDE_FILES = new Set([
  '.DS_Store',
  'composer.lock',
  'package-lock.json',
  'compose.yaml',
  'compose.debug.yaml',
  'wp-config.php',
  'Dockerfile',
  '.gitignore',
  '.env',
  '.dockerignore',
])

// طبق export-zip.py: is_excluded(rel_root) با startswith روی هر مسیر EXCLUDE_DIRS —
// این‌جا با مرز «/» دقیق‌تر پیاده شده تا «wp-content/cache-old» را اشتباهی exclude نکند.
export function isExcludedDir(relDirPosix: string): boolean {
  if (relDirPosix === '.' || relDirPosix === '') return false
  for (const ex of EXCLUDE_DIRS) {
    if (relDirPosix === ex || relDirPosix.startsWith(`${ex}/`)) return true
  }
  return false
}

function listPackableFiles(root: string): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    const relDir = relative(root, dir).split(sep).join('/')
    if (isExcludedDir(relDir)) return
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        walk(join(dir, entry.name))
      } else if (entry.isFile()) {
        if (EXCLUDE_FILES.has(entry.name)) continue
        out.push(join(dir, entry.name))
      }
    }
  }
  walk(root)
  return out
}

export interface PackageOptions {
  sourceDir: string
  outputZipPath: string
}

export interface PackageResult {
  zipPath: string
  fileCount: number
}

export async function packageTree(options: PackageOptions): Promise<PackageResult> {
  const { sourceDir, outputZipPath } = options
  if (!existsSync(sourceDir)) {
    throw new Error(`sourceDir وجود ندارد: ${sourceDir}`)
  }

  const files = listPackableFiles(sourceDir)

  await new Promise<void>((resolve, reject) => {
    const output = createWriteStream(outputZipPath)
    const archive = archiver('zip', { zlib: { level: 9 } })

    output.on('close', () => resolve())
    archive.on('error', (err) => reject(err))
    archive.pipe(output)

    for (const absPath of files) {
      archive.file(absPath, { name: relative(sourceDir, absPath).split(sep).join('/') })
    }

    archive.finalize()
  })

  return { zipPath: outputZipPath, fileCount: files.length }
}
