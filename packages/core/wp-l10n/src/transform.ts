import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { matchesAnyGlob } from './glob'
import { allRules, defaultMirrorParams, type MirrorParams, type Rule } from './rules'

export interface TransformOptions {
  sourceDir: string
  outputDir: string
  rules?: Rule[]
  params?: Partial<MirrorParams>
}

export interface TransformResult {
  outputDir: string
  // هر مسیر نسبی که پیمانه محتوایش را عوض کرد، حذف کرد یا اضافه کرد (رفتار
  // regex/rtl-sibling-only/structural/remove-files/add-files همه این‌جا جمع می‌شوند)
  changedFiles: string[]
}

function listFiles(root: string): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else if (entry.isFile()) {
        out.push(full)
      }
    }
  }
  walk(root)
  return out
}

// طبق dev/font-replacement/perisan-font.py: برای هر پوشه، نام‌های بدون پسوند فایل‌های
// دارای «-rtl» را (با حذف «-rtl») جمع می‌کند؛ فایلی که «-rtl» ندارد ولی هم‌نام یکی از
// همین‌هاست، رد می‌شود. splitext مانند پایتون فقط آخرین نقطه را پسوند می‌گیرد.
function splitExt(fileName: string): { stem: string; ext: string } {
  const idx = fileName.lastIndexOf('.')
  if (idx <= 0) return { stem: fileName, ext: '' }
  return { stem: fileName.slice(0, idx), ext: fileName.slice(idx) }
}

function rtlSkipSet(fileNamesInDir: string[]): Set<string> {
  const set = new Set<string>()
  for (const name of fileNamesInDir) {
    if (name.includes('-rtl')) {
      const { stem } = splitExt(name)
      set.add(stem.replace(/-rtl/g, ''))
    }
  }
  return set
}

function applyReplacements(content: string, replacements: Array<{ pattern: RegExp; replace: string }>): string {
  let next = content
  for (const { pattern, replace } of replacements) {
    next = next.replace(pattern, replace)
  }
  return next
}

export function transformTree(options: TransformOptions): TransformResult {
  const { sourceDir, outputDir } = options
  if (!existsSync(sourceDir)) {
    throw new Error(`sourceDir وجود ندارد: ${sourceDir}`)
  }
  if (relative(sourceDir, outputDir) === '') {
    throw new Error('outputDir باید با sourceDir متفاوت باشد — تبدیل باید روی کپی اجرا شود، نه درجا')
  }

  cpSync(sourceDir, outputDir, { recursive: true })

  const rules = options.rules ?? allRules
  const params: MirrorParams = { ...defaultMirrorParams, ...options.params }
  const changedFiles: string[] = []

  const regexRules = rules.filter((r): r is Extract<Rule, { strategy: 'regex' }> => r.strategy === 'regex')
  const rtlRules = rules.filter((r): r is Extract<Rule, { strategy: 'rtl-sibling-only' }> => r.strategy === 'rtl-sibling-only')
  const structuralRules = rules.filter((r): r is Extract<Rule, { strategy: 'structural' }> => r.strategy === 'structural')
  const removeFilesRules = rules.filter((r): r is Extract<Rule, { strategy: 'remove-files' }> => r.strategy === 'remove-files')
  const addFilesRules = rules.filter((r): r is Extract<Rule, { strategy: 'add-files' }> => r.strategy === 'add-files')

  const allFiles = listFiles(outputDir)

  for (const absPath of allFiles) {
    const relPath = relative(outputDir, absPath)
    let content: string | undefined
    let changed = false

    for (const rule of regexRules) {
      if (!matchesAnyGlob(relPath, rule.files)) continue
      if (content === undefined) content = readFileSync(absPath, 'utf-8')
      const next = applyReplacements(content, rule.replacements(params))
      if (next !== content) {
        content = next
        changed = true
      }
    }

    if (content !== undefined && changed) {
      writeFileSync(absPath, content, 'utf-8')
      changedFiles.push(relPath)
    }
  }

  if (rtlRules.length > 0) {
    const byDir = new Map<string, string[]>()
    for (const absPath of allFiles) {
      const dir = absPath.slice(0, absPath.length - (absPath.split(sep).pop()?.length ?? 0))
      const list = byDir.get(dir) ?? []
      list.push(absPath.split(sep).pop() as string)
      byDir.set(dir, list)
    }

    for (const absPath of allFiles) {
      const relPath = relative(outputDir, absPath)
      const fileName = absPath.split(sep).pop() as string
      const dir = absPath.slice(0, absPath.length - fileName.length)
      const { stem } = splitExt(fileName)

      for (const rule of rtlRules) {
        if (!matchesAnyGlob(relPath, rule.files)) continue

        const skipSet = rtlSkipSet(byDir.get(dir) ?? [])
        if (!stem.includes('-rtl') && skipSet.has(stem)) continue

        const isMinified = fileName.endsWith('.min.css')
        const content = readFileSync(absPath, 'utf-8')
        const next = applyReplacements(content, rule.replacements(params, isMinified))
        if (next !== content) {
          writeFileSync(absPath, next, 'utf-8')
          if (!changedFiles.includes(relPath)) changedFiles.push(relPath)
        }
      }
    }
  }

  if (structuralRules.length > 0) {
    for (const absPath of allFiles) {
      if (!existsSync(absPath)) continue // ممکن است remove-files هنوز اجرا نشده باشد، ولی احتیاط بی‌ضرر است
      const relPath = relative(outputDir, absPath)
      let content: string | undefined
      let changed = false

      for (const rule of structuralRules) {
        if (!matchesAnyGlob(relPath, rule.files)) continue
        if (content === undefined) content = readFileSync(absPath, 'utf-8')

        for (const edit of rule.edits(params)) {
          if (content.includes(edit.alreadyApplied)) continue // idempotent: قبلاً اعمال شده

          const occurrences = content.split(edit.anchor).length - 1
          if (occurrences === 0) {
            throw new Error(
              `لنگر پیدا نشد — قاعده‌ی «${rule.id}» (edit: ${edit.id}) روی «${relPath}»: ساختار فایل در نسخه‌ی بالادست تغییر کرده و این قاعده باید بازبینی شود.`,
            )
          }
          const expected = edit.occurrences ?? 1
          if (occurrences !== expected) {
            throw new Error(
              `تعداد رخداد لنگر با انتظار مطابقت ندارد — قاعده‌ی «${rule.id}» (edit: ${edit.id}) روی «${relPath}»: انتظار ${expected} رخداد، ${occurrences} پیدا شد.`,
            )
          }

          content = content.split(edit.anchor).join(edit.replacement)
          changed = true
        }
      }

      if (content !== undefined && changed) {
        writeFileSync(absPath, content, 'utf-8')
        if (!changedFiles.includes(relPath)) changedFiles.push(relPath)
      }
    }
  }

  for (const rule of removeFilesRules) {
    for (const absPath of allFiles) {
      if (!existsSync(absPath)) continue
      const relPath = relative(outputDir, absPath)
      if (!matchesAnyGlob(relPath, rule.files)) continue
      unlinkSync(absPath)
      if (!changedFiles.includes(relPath)) changedFiles.push(relPath)
    }
  }

  for (const rule of addFilesRules) {
    for (const absSrc of listFiles(rule.assetsDir)) {
      const relPath = relative(rule.assetsDir, absSrc).split(sep).join('/')
      const absDst = join(outputDir, relPath)
      const srcBuf = readFileSync(absSrc)
      const same = existsSync(absDst) && srcBuf.equals(readFileSync(absDst))
      if (same) continue // idempotent: محتوا از قبل یکسان است

      mkdirSync(dirname(absDst), { recursive: true })
      writeFileSync(absDst, srcBuf)
      if (!changedFiles.includes(relPath)) changedFiles.push(relPath)
    }
  }

  return { outputDir, changedFiles }
}
