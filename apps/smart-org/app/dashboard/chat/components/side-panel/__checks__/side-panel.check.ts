// __checks__/side-panel.check.ts — کارت ۵۳
//
// توابع خالص export‌شده‌ی پنل کناری را بدون React/Browser اجرا می‌کند.
// `npx tsx <این فایل>` ⇒ exit 0 اگر همه بگذرند.
//
// مسیرهای نسبی مستقیم (نه alias) چون tsx بدون next.config alias نمی‌شناسد.

import { buildEnvironmentRows, orderTimeline } from '../utils'
import type { ConsoleSessionRow, ConsoleTimelineLine } from '../../../../../../lib/console/types'

// ─── کمکی ─────────────────────────────────────────────────────────────────

let passed = 0
let failed = 0

function assert(condition: boolean, message: string): void {
  if (condition) {
    console.log(`  ✓ ${message}`)
    passed++
  } else {
    console.error(`  ✗ ${message}`)
    failed++
  }
}

function assertFalse(condition: boolean, message: string): void {
  assert(!condition, message)
}

// ─── آزمون‌های buildEnvironmentRows ───────────────────────────────────────

console.log('\n[buildEnvironmentRows]')

const fullRow: ConsoleSessionRow = {
  station: 'zeynali',
  id: 'abc123',
  cwd: '/home/saeed/projects/atlas-platform',
  kind: 'background',
  state: 'working',
  startedAt: Date.now() - 300_000,
}

const rows = buildEnvironmentRows(fullRow)

assert(rows.some((r) => r.label === 'ایستگاه' && r.value === 'zeynali'), 'station row exists')
assert(
  rows.some((r) => r.label === 'پوشه' && r.value === '/home/saeed/projects/atlas-platform' && r.ltr === true),
  'cwd row exists with ltr=true',
)
assert(rows.some((r) => r.label === 'نوع'), 'kind row exists')
assert(rows.some((r) => r.label === 'وضعیت'), 'state row exists')
assert(rows.some((r) => r.label === 'شروع'), 'startedAt row exists')

// ردیف بی cwd ⇒ سطر پوشه نیست
const noCwdRow: ConsoleSessionRow = { station: 'zeynali' }
const noCwdRows = buildEnvironmentRows(noCwdRow)
assertFalse(noCwdRows.some((r) => r.label === 'پوشه'), 'cwd row absent when cwd is missing')

// هیچ کلید context/branch در خروجی
const labels = rows.map((r) => r.label.toLowerCase())
assertFalse(labels.some((k) => k.includes('context') || k.includes('کانتکست')), 'no "context" key')
assertFalse(labels.some((k) => k.includes('branch') || k.includes('شاخه')), 'no "branch" key')

// ─── آزمون‌های orderTimeline ───────────────────────────────────────────────

console.log('\n[orderTimeline]')

// ۶۰ خط ⇒ ۵۰ و جدیدترین اول
const sixtyLines: ConsoleTimelineLine[] = Array.from({ length: 60 }, (_, i) => ({
  at: new Date(1_000_000 + i * 1000).toISOString(),
  state: i % 5 === 0 ? 'working' : undefined,
  text: `line-${i}`,
}))

const ordered = orderTimeline(sixtyLines, 50)

assert(ordered.length === 50, `60 lines → 50 (got ${ordered.length})`)
assert(ordered[0].text === 'line-59', `newest first (got ${ordered[0].text})`)
assert(ordered[49].text === 'line-10', `oldest last within window (got ${ordered[49].text})`)

// ۱۰ خط ⇒ همه، جدیدترین اول
const tenLines: ConsoleTimelineLine[] = Array.from({ length: 10 }, (_, i) => ({
  at: new Date(2_000_000 + i * 1000).toISOString(),
  text: `t-${i}`,
}))
const ordered10 = orderTimeline(tenLines, 50)
assert(ordered10.length === 10, '10 lines → 10')
assert(ordered10[0].text === 't-9', 'newest first (10-line case)')

// ─── نتیجه ─────────────────────────────────────────────────────────────────

console.log(`\nنتیجه: ${passed} گذشت، ${failed} ناموفق\n`)
if (failed > 0) {
  process.exit(1)
}
