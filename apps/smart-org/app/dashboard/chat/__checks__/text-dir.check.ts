/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/text-dir.check.ts
 *
 * Verifies textDir() and splitParagraphs() from text-dir.ts.
 * Exits 1 on any failure, 0 on all pass.
 */
import { textDir, splitParagraphs } from '../text-dir'

let failures = 0

function check(label: string, got: unknown, want: unknown) {
  const gotStr = JSON.stringify(got)
  const wantStr = JSON.stringify(want)
  if (gotStr === wantStr) {
    process.stdout.write(`ok   ${label}\n`)
  } else {
    process.stderr.write(`FAIL ${label}: got ${gotStr}, want ${wantStr}\n`)
    failures++
  }
}

// ── textDir ───────────────────────────────────────────────────────────────────

// A line with one Persian word must be rtl even if the first word is English.
check('mixed: English then Persian → rtl',
  textDir('`git` را بزن'), 'rtl')

// Pure English is ltr.
check('pure English → ltr',
  textDir('hello world'), 'ltr')

// A string that starts with digits and has one Persian word is still rtl.
check('Persian word with number → rtl',
  textDir('فقط ۱ کلمه: test'), 'rtl')

// Empty string: no Persian chars → ltr.
check('empty string → ltr',
  textDir(''), 'ltr')

// A technical path with no Persian is ltr.
check('file path → ltr',
  textDir('/home/user/.config/file.ts'), 'ltr')

// Arabic characters (non-Persian) are also rtl.
check('Arabic word → rtl',
  textDir('مرحباً بالعالم'), 'rtl')

// A line that starts with an English command but contains Persian explanation.
check('English command + Persian description → rtl',
  textDir('git commit -m "پیام کامیت"'), 'rtl')

// Arabic Presentation Forms (U+FB50..U+FDFF) — form used in some fonts.
check('Arabic Presentation Form → rtl',
  textDir('ﭐ'), 'rtl')

// ── splitParagraphs ───────────────────────────────────────────────────────────

// Two paragraphs separated by a blank line.
check('two paragraphs → 2 items',
  splitParagraphs('سلام\n\nhello'), ['سلام', 'hello'])

// Three consecutive newlines still produce two paragraphs.
check('triple newline → 2 items',
  splitParagraphs('para one\n\n\npara two'), ['para one', 'para two'])

// A single paragraph (no blank line) is returned as-is.
check('single paragraph → 1 item',
  splitParagraphs('فقط یک پاراگراف'), ['فقط یک پاراگراف'])

// Leading/trailing whitespace is trimmed from each paragraph.
check('whitespace trimmed',
  splitParagraphs('  hello  \n\n  world  '), ['hello', 'world'])

// Blank-line-only input produces an empty array.
check('blank input → []',
  splitParagraphs('   \n\n   '), [])

// A two-paragraph message where one is English and one is Persian —
// the realistic case that motivated this feature.
check('mixed-language two paragraphs',
  splitParagraphs('Use `git` to commit.\n\nسپس پوش کن.'),
  ['Use `git` to commit.', 'سپس پوش کن.'])

// ── combined: textDir on each splitParagraphs result ─────────────────────────

const mixed = splitParagraphs('Use `git` to commit.\n\nسپس پوش کن.')
check('first paragraph of mixed → ltr', textDir(mixed[0]!), 'ltr')
check('second paragraph of mixed → rtl', textDir(mixed[1]!), 'rtl')

// ── summary ───────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed\n`)
  process.exit(1)
}
process.stdout.write('\nall checks passed\n')
