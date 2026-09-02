import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

function listFiles(root: string): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.isFile()) out.push(relative(root, full).split(sep).join('/'))
    }
  }
  walk(root)
  return out
}

export type DiffReason = 'missing-in-output' | 'missing-in-ground-truth' | 'content-mismatch'

export interface FileDiff {
  path: string
  reason: DiffReason
}

export interface VerifyResult {
  matchedFiles: number
  mismatchedFiles: number
  diffs: FileDiff[]
}

// آزمون پذیرش بخش ۲ سند WP_LOCALIZATION.md: خروجی خط لوله را با یک درخت
// ground-truth دیف می‌گیرد. صفر شدن دیف معیار فاز ۱ است، نه فاز ۰ — این‌جا فقط
// ابزار اندازه‌گیری است.
export function verifyAgainstGroundTruth(pipelineOutputDir: string, groundTruthDir: string): VerifyResult {
  if (!existsSync(pipelineOutputDir)) throw new Error(`pipelineOutputDir وجود ندارد: ${pipelineOutputDir}`)
  if (!existsSync(groundTruthDir)) throw new Error(`groundTruthDir وجود ندارد: ${groundTruthDir}`)

  const outputFiles = new Set(listFiles(pipelineOutputDir))
  const groundTruthFiles = new Set(listFiles(groundTruthDir))

  const diffs: FileDiff[] = []
  let matchedFiles = 0

  for (const path of groundTruthFiles) {
    if (!outputFiles.has(path)) {
      diffs.push({ path, reason: 'missing-in-output' })
      continue
    }
    const a = readFileSync(join(pipelineOutputDir, path))
    const b = readFileSync(join(groundTruthDir, path))
    if (a.equals(b)) {
      matchedFiles++
    } else {
      diffs.push({ path, reason: 'content-mismatch' })
    }
  }

  for (const path of outputFiles) {
    if (!groundTruthFiles.has(path)) {
      diffs.push({ path, reason: 'missing-in-ground-truth' })
    }
  }

  return { matchedFiles, mismatchedFiles: diffs.length, diffs }
}
