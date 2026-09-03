import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, relative, sep } from 'node:path'
import { matchesAnyGlob } from './glob'
import { defaultExclusions, type ExclusionEntry } from './exclusions'

// پیمایش معمولی دایرکتوری — برای پیمانه‌ی خروجی خط‌لوله همیشه از همین استفاده
// می‌شود (تازه خودمان ساخته‌ایمش، همیشه قابل‌خواندن است). خطای EACCES روی یک
// زیرشاخه را نادیده می‌گیرد به‌جای کرش کامل — مسیرهای رد‌شده صرفاً در فهرست
// نمی‌آیند و به‌عنوان «missing» گزارش می‌شوند، نه این‌که کل verify متوقف شود.
function listFilesByWalk(root: string): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.isFile()) out.push(relative(root, full).split(sep).join('/'))
    }
  }
  walk(root)
  return out
}

// برای ریشه‌ی ground truth (مخزن فورک وردپرس)، به‌جای پیمایش خام دایرکتوری از
// `git ls-files` استفاده می‌کنیم: مخزن مبدأ کنار محتوای هسته چیزهایی مثل
// latest/ (کش build و db_data با مالکیت docker/root — غیرقابل‌خواندن)،
// elementor-pro-localization/ و «وردپرس/» را هم دارد که هیچ‌کدام ردیابی‌شده
// نیستند و بخشی از خروجی این خط‌لوله نمی‌شوند. git ls-files همان چیزی را
// برمی‌گرداند که فورک واقعاً *متعهد کرده* — تعریف دقیق‌تر «ground truth» از
// یک پیمایش خام دایرکتوری. اگر ریشه یک مخزن گیت نبود (یا git در دسترس نبود)،
// به پیمایش معمولی برمی‌گردد.
function listGroundTruthFiles(root: string): string[] {
  try {
    const out = execFileSync('git', ['ls-files'], { cwd: root, maxBuffer: 1024 * 1024 * 64, stdio: ['ignore', 'pipe', 'ignore'] })
    return out.toString('utf-8').split('\n').filter(Boolean)
  } catch {
    return listFilesByWalk(root)
  }
}

export type DiffReason = 'missing-in-output' | 'missing-in-ground-truth' | 'content-mismatch'

export interface FileDiff {
  path: string
  reason: DiffReason
}

export interface ExplainedDiff extends FileDiff {
  bucket: ExclusionEntry['bucket']
  exclusionReason: string
}

export interface VerifyResult {
  matchedFiles: number
  mismatchedFiles: number
  diffs: FileDiff[]
  // دیف‌هایی که در exclusions.ts با دلیل ثبت شده‌اند (upstream-fetch یا explicit-exclusion)
  explainedDiffs: ExplainedDiff[]
  // معیار قبولی فاز ۱: باید [] باشد. هر عضو یعنی یا قاعده جانیفتاده یا استثنای مستندنشده.
  unexplainedDiffs: FileDiff[]
}

// آزمون پذیرش بخش ۲ سند WP_LOCALIZATION.md: خروجی خط لوله را با یک درخت
// ground-truth دیف می‌گیرد. exclusions (پیش‌فرض: defaultExclusions) دیف‌های
// آگاهانه/خارج-از-دامنه را از unexplainedDiffs جدا می‌کند — معیار قبولی «دیف
// غیرقابل‌توضیح = صفر» است، نه «کل دیف = صفر».
export function verifyAgainstGroundTruth(
  pipelineOutputDir: string,
  groundTruthDir: string,
  exclusions: ExclusionEntry[] = defaultExclusions,
): VerifyResult {
  if (!existsSync(pipelineOutputDir)) throw new Error(`pipelineOutputDir وجود ندارد: ${pipelineOutputDir}`)
  if (!existsSync(groundTruthDir)) throw new Error(`groundTruthDir وجود ندارد: ${groundTruthDir}`)

  const outputFiles = new Set(listFilesByWalk(pipelineOutputDir))
  const groundTruthFiles = new Set(listGroundTruthFiles(groundTruthDir))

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

  const explainedDiffs: ExplainedDiff[] = []
  const unexplainedDiffs: FileDiff[] = []
  for (const diff of diffs) {
    const match = exclusions.find((ex) => matchesAnyGlob(diff.path, [ex.pattern]))
    if (match) {
      explainedDiffs.push({ ...diff, bucket: match.bucket, exclusionReason: match.reason })
    } else {
      unexplainedDiffs.push(diff)
    }
  }

  return { matchedFiles, mismatchedFiles: diffs.length, diffs, explainedDiffs, unexplainedDiffs }
}
