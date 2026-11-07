/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/markdown.check.ts
 *
 * Verifies the table-cell utilities (splitTableCells, parseCellAlign,
 * isTableSeparator) still exported from markdown.tsx, and the textDir()
 * direction rule that every block component uses.
 *
 * parseMarkdownBlocks was removed when the renderer was replaced by
 * react-markdown (SMO-M30).  Table/task-list/nested-list/code parsing is
 * now react-markdown's responsibility (tested in integration / impl-verify).
 *
 * Exits 1 on any failure, 0 on all pass.
 */
import { splitTableCells, parseCellAlign, isTableSeparator } from '../markdown'
import { textDir } from '../text-dir'

let failures = 0

function check(label: string, got: unknown, want: unknown) {
  const gotStr = JSON.stringify(got)
  const wantStr = JSON.stringify(want)
  if (gotStr === wantStr) {
    process.stdout.write(`ok   ${label}\n`)
  } else {
    process.stderr.write(`FAIL ${label}:\n  got  ${gotStr}\n  want ${wantStr}\n`)
    failures++
  }
}

// ── splitTableCells ───────────────────────────────────────────────────────────

check('simple row', splitTableCells('| a | b | c |'), ['a', 'b', 'c'])
check('no leading/trailing pipes', splitTableCells('a | b | c'), ['a', 'b', 'c'])
check('escaped pipe in cell', splitTableCells('| a\\|b | c |'), ['a|b', 'c'])
check('extra spaces trimmed', splitTableCells('|  hello  |  world  |'), ['hello', 'world'])

// ── parseCellAlign ────────────────────────────────────────────────────────────

check('center :---:', parseCellAlign(':---:'), 'center')
check('left :---',   parseCellAlign(':---'),  'left')
check('right ---:',  parseCellAlign('---:'),  'right')
check('default ---', parseCellAlign('---'),   null)
check('default with spaces', parseCellAlign(' --- '), null)
check('center with spaces', parseCellAlign(' :--: '), 'center')

// ── isTableSeparator ──────────────────────────────────────────────────────────

check('valid separator', isTableSeparator('|---|---|---|'), true)
check('valid with alignment', isTableSeparator('| :--- | ---: | :---: |'), true)
check('not separator (text)', isTableSeparator('| foo | bar |'), false)
check('not separator (empty)', isTableSeparator(''), false)

// ── textDir — direction rule that every block component applies ───────────────
// The rule (SMO-M30): if a string contains any Arabic/Persian character the
// direction is 'rtl', otherwise 'ltr'.  This is what every p/li/h*/blockquote/
// th/td component computes for its own dir= attribute.

// A line with one Persian word is rtl even if the first word is English.
check('mixed: English then Persian → rtl',
  textDir('`git` را بزن'), 'rtl')

// Pure English/code is ltr.
check('pure English → ltr',
  textDir('const x = "hello"'), 'ltr')

// A technical sentence starting with a path but containing Persian is rtl.
check('path + Persian → rtl',
  textDir('/home/user: فایل پیدا نشد'), 'rtl')

// A table header cell that is a Persian word is rtl.
check('table header cell (Persian) → rtl',
  textDir('نام'), 'rtl')

// A table cell with an English value is ltr.
check('table cell (English) → ltr',
  textDir('Ali'), 'ltr')

// A task-list item text with Persian is rtl.
check('task item (Persian) → rtl',
  textDir('بررسی کد'), 'rtl')

// A code block label (language tag) is always treated as ltr externally,
// but textDir('typescript') returns ltr regardless.
check('code language tag → ltr',
  textDir('typescript'), 'ltr')

// A heading whose text mixes English tech terms + Persian explanation is rtl.
check('heading: English + Persian → rtl',
  textDir('API مدیریت کاربران'), 'rtl')

// A nested list item that starts with an English bullet but contains Persian is rtl.
check('nested list Persian item → rtl',
  textDir('  - گزینه دوم'), 'rtl')

// Empty string: no Persian chars → ltr.
check('empty string → ltr',
  textDir(''), 'ltr')

// ── summary ───────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed\n`)
  process.exit(1)
}
process.stdout.write('\nall checks passed\n')
