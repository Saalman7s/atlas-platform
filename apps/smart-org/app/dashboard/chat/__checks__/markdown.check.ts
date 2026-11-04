/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/markdown.check.ts
 *
 * Verifies parseMarkdownBlocks, splitTableCells, parseCellAlign, and
 * isTableSeparator from markdown.tsx.
 * Exits 1 on any failure, 0 on all pass.
 */
import {
  parseMarkdownBlocks,
  splitTableCells,
  parseCellAlign,
  isTableSeparator,
} from '../markdown'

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

// ── parseMarkdownBlocks — table ────────────────────────────────────────────────

const tableSource = `
| Name | Score |
|------|-------|
| Ali  | ۱۰۰   |
| Bob  | 85    |
`.trim()

const tableBlocks = parseMarkdownBlocks(tableSource)
check('table: one block', tableBlocks.length, 1)
check('table: kind', tableBlocks[0]?.kind, 'table')
if (tableBlocks[0]?.kind === 'table') {
  check('table: headers', tableBlocks[0].headers, ['Name', 'Score'])
  check('table: aligns', tableBlocks[0].aligns, [null, null])
  check('table: row count', tableBlocks[0].rows.length, 2)
  check('table: row 0', tableBlocks[0].rows[0], ['Ali', '۱۰۰'])
  check('table: row 1', tableBlocks[0].rows[1], ['Bob', '85'])
}

// Table with explicit alignment
const alignedTable = `| A | B | C |\n|:--|:--:|--:|\n| 1 | 2 | 3 |`
const alignedBlocks = parseMarkdownBlocks(alignedTable)
check('aligned table: kind', alignedBlocks[0]?.kind, 'table')
if (alignedBlocks[0]?.kind === 'table') {
  check('aligned table: aligns', alignedBlocks[0].aligns, ['left', 'center', 'right'])
}

// Table with escaped pipe in a cell
const escapedTable = `| Path | Note |\n|------|------|\n| a\\|b | ok   |`
const escapedBlocks = parseMarkdownBlocks(escapedTable)
if (escapedBlocks[0]?.kind === 'table') {
  check('escaped pipe in cell', escapedBlocks[0].rows[0]?.[0], 'a|b')
}

// Table followed by a paragraph
const mixedSource = `| H |\n|---|\n| v |\n\nHello`
const mixedBlocks = parseMarkdownBlocks(mixedSource)
check('table then paragraph: 2 blocks', mixedBlocks.length, 2)
check('table then paragraph: kinds', mixedBlocks.map((b) => b.kind), ['table', 'paragraph'])

// ── parseMarkdownBlocks — task lists ─────────────────────────────────────────

const taskSource = `- [ ] pending\n- [x] done\n- [X] also done`
const taskBlocks = parseMarkdownBlocks(taskSource)
check('task list: one block', taskBlocks.length, 1)
check('task list: kind', taskBlocks[0]?.kind, 'list')
if (taskBlocks[0]?.kind === 'list') {
  check('task list: ordered=false', taskBlocks[0].ordered, false)
  check('task list: items', taskBlocks[0].items, ['[ ] pending', '[x] done', '[X] also done'])
}

// Mixed list (task + regular items) — the renderer handles display, parser stores raw text
const mixedListSource = `- [ ] todo\n- regular item\n- [x] done`
const mixedListBlocks = parseMarkdownBlocks(mixedListSource)
check('mixed list: one block', mixedListBlocks.length, 1)
if (mixedListBlocks[0]?.kind === 'list') {
  check('mixed list: items[0]', mixedListBlocks[0].items[0], '[ ] todo')
  check('mixed list: items[1]', mixedListBlocks[0].items[1], 'regular item')
  check('mixed list: items[2]', mixedListBlocks[0].items[2], '[x] done')
}

// ── summary ───────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed\n`)
  process.exit(1)
}
process.stdout.write('\nall checks passed\n')
