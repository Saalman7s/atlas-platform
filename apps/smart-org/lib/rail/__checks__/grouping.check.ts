/**
 * کارت ۴۵ — چکِ خالصِ منطق ریل. اجرا (از `apps/smart-org`):
 *   ../../node_modules/.bin/tsx lib/rail/__checks__/grouping.check.ts
 * یا از ریشه‌ی مخزن:
 *   npx tsx apps/smart-org/lib/rail/__checks__/grouping.check.ts
 *
 * exit 1 روی هر شکست، exit 0 روی همه‌پاس. الگو از
 * `app/dashboard/console/components/__checks__/session-classify.check.ts`.
 */
import {
  DATE_BUCKET_LABEL,
  NO_FOLDER_LABEL,
  RAIL_KIND_LABEL,
  UNKNOWN_ENV_LABEL,
  buildRailGroups,
  dateBucket,
  jalaliDayKey,
  matchesSearch,
  normalizeFa,
  railItemKey,
  tehranDayIndex,
} from '../grouping'
import { conversationToRailItem, sessionRowsToRailItems, sessionToRailItem } from '../adapt'
import { DEFAULT_RAIL_FILTER, parseRailFilter, type RailFilter, type RailItem } from '../types'
import type { ConsoleSessionRow } from '@/app/dashboard/console/types'

let failures = 0

function check(label: string, got: unknown, want: unknown) {
  const g = JSON.stringify(got)
  const w = JSON.stringify(want)
  if (g === w) {
    process.stdout.write(`ok   ${label}\n`)
  } else {
    process.stderr.write(`FAIL ${label}: got ${g}, want ${w}\n`)
    failures++
  }
}

function filter(overrides: Partial<RailFilter> = {}): RailFilter {
  return { ...DEFAULT_RAIL_FILTER, ...overrides }
}

/* ── زمان‌های ثابت، همه نسبت به نیمه‌شبِ تهران ─────────────────────────── */

// ۱۴۰۵/۰۸/۰۴ ساعت ۱۲:۰۰ تهران = 2026-10-26T08:30:00Z
const NOW = Date.UTC(2026, 9, 26, 8, 30, 0)
const MIN = 60_000
const DAY = 86_400_000
// نیمه‌شبِ تهرانِ همان روز = 2026-10-25T20:30:00Z
const TEHRAN_MIDNIGHT = Date.UTC(2026, 9, 25, 20, 30, 0)

/* ── ۱. مرزِ «دیروز/امروز» دقیقاً روی نیمه‌شب تهران ───────────────────── */

check('نیمه‌شب تهران → امروز', dateBucket(TEHRAN_MIDNIGHT, NOW), 'today')
check('یک دقیقه پیش از نیمه‌شب تهران → دیروز', dateBucket(TEHRAN_MIDNIGHT - MIN, NOW), 'yesterday')
check('یک میلی‌ثانیه پیش از نیمه‌شب → دیروز', dateBucket(TEHRAN_MIDNIGHT - 1, NOW), 'yesterday')
// 🔴 تله‌ی `AGENTS.md`: ۰۲:۰۰ ی تهران در UTC همان روزِ *قبل* است. اگر مرز
// با UTC حساب می‌شد، این ردیف «دیروز» می‌افتاد؛ باید «امروز» باشد.
check('۰۲:۰۰ تهران → امروز (نه دیروز)', dateBucket(TEHRAN_MIDNIGHT + 2 * 60 * MIN, NOW), 'today')
check('۷ روز پیش → ۷ روز گذشته', dateBucket(TEHRAN_MIDNIGHT - 6 * DAY, NOW), 'week')
check('۸ روز پیش → قدیمی‌تر', dateBucket(TEHRAN_MIDNIGHT - 8 * DAY, NOW), 'older')

// افرازِ `tehranDayIndex` باید همان افرازِ تقویم جلالی (`toJalali`) باشد —
// یعنی ادعای «سطل‌ها جلالی‌اند، نه میلادی» سنجیده شود، نه فرض.
let partitionMismatch = 0
for (let i = 0; i < 400; i++) {
  const a = TEHRAN_MIDNIGHT - i * DAY
  const b = a + 23 * 60 * MIN + 59 * MIN // همان روزِ تهران، ۲۳:۵۹
  if (tehranDayIndex(a) !== tehranDayIndex(b)) partitionMismatch++
  if (jalaliDayKey(a) !== jalaliDayKey(b)) partitionMismatch++
  const prev = a - MIN // یک دقیقه قبل‌تر = روزِ قبل
  if (tehranDayIndex(prev) === tehranDayIndex(a)) partitionMismatch++
  if (jalaliDayKey(prev) === jalaliDayKey(a)) partitionMismatch++
}
check('افرازِ روزِ تهران == افرازِ تقویم جلالی (۴۰۰ روز)', partitionMismatch, 0)

/* ── داده‌ی نمونه ──────────────────────────────────────────────────────── */

function sessionRow(overrides: Partial<ConsoleSessionRow>): ConsoleSessionRow {
  return { station: 'zeynali', kind: 'background', id: 'aaa', startedAt: NOW - 30 * MIN, ...overrides }
}

const rows: ConsoleSessionRow[] = [
  sessionRow({ id: 's1', name: 'مدیر — کارسپاری', state: 'blocked', station: 'zeynali', cwd: '/home/saeed/projects/aatilis_ops' }),
  sessionRow({ id: 's2', name: 'کارگر — ریل چپ', state: 'working', station: 'saeed', cwd: '/home/saeed/projects/atlas-platform' }),
  sessionRow({ id: 's3', name: 'سشن تمام‌شده', state: 'done', station: 'redman', cwd: '/home/saeed/projects/shaback' }),
  sessionRow({ id: 's4', name: 'سشن متوقف', state: 'stopped', station: 'redman', startedAt: TEHRAN_MIDNIGHT - 3 * DAY }),
  sessionRow({ id: 's5', name: 'سشن بی‌کار', state: 'idle', station: 'saeed' }),
  sessionRow({ id: 's6', name: 'سشن ناموفق', state: 'failed', station: 'zeynali' }),
  // بیرون می‌مانند: ایستگاهِ خراب، و سشنِ interactive
  { station: 'broken', error: 'ssh failed' },
  sessionRow({ id: 's7', kind: 'interactive', name: 'ترمینالِ زنده' }),
]

const sessionItems = sessionRowsToRailItems(rows)
check('صافیِ ردیف‌های خام: ۶ سشنِ پس‌زمینه', sessionItems.length, 6)

const conversations = [
  { id: 'c1', title: 'گفتگوی امروز', route: 'CLAUDE', model: 'zeynali', archivedAt: null, createdAt: '', updatedAt: new Date(NOW - 5 * MIN).toISOString() },
  { id: 'c2', title: '', route: 'OLLAMA', model: null, archivedAt: null, createdAt: '', updatedAt: new Date(TEHRAN_MIDNIGHT - MIN).toISOString() },
]
const convItems = conversations.map((c) => conversationToRailItem(c))
check('عنوانِ خالی ⇒ «گفتگوی بی‌عنوان»', convItems[1].title, 'گفتگوی بی‌عنوان')

const all: RailItem[] = [...convItems, ...sessionItems]

/* ── ۲. پنج حالتِ گروه‌بندی ───────────────────────────────────────────── */

const none = buildRailGroups(all, filter(), NOW)
check('بدون گروه ⇒ یک گروهِ بی‌برچسب', [none.length, none[0].label], [1, ''])
// پیش‌فرض: پایان‌یافته‌ها خاموش ⇒ ۲ گفتگو + ۴ سشن
check('بدون گروه ⇒ ۶ ردیف (پایان‌یافته‌ها پنهان)', none[0].items.length, 6)

const byDate = buildRailGroups(all, filter({ groupBy: 'date' }), NOW)
check(
  'گروه‌بندی تاریخ ⇒ امروز/دیروز',
  byDate.map((g) => g.label),
  [DATE_BUCKET_LABEL.today, DATE_BUCKET_LABEL.yesterday],
)

const byStatus = buildRailGroups(all, filter({ groupBy: 'status' }), NOW)
check(
  'گروه‌بندی وضعیت ⇒ زرد، سبز، قرمز، خاکستری به همین ترتیب',
  byStatus.map((g) => g.label),
  ['منتظر پاسخ', 'در حال کار', 'قطع‌شده', 'بی‌کار یا تمام‌شده'],
)

const byFolder = buildRailGroups(all, filter({ groupBy: 'folder' }), NOW)
// ۳. گفتگوی بی `cwd` در «بدون پوشه» — و آن سطل همیشه آخر است
check('گروه‌بندی پوشه ⇒ «بدون پوشه» آخرین گروه', byFolder[byFolder.length - 1].label, NO_FOLDER_LABEL)
check(
  'گروه‌بندی پوشه ⇒ هر دو گفتگو زیر «بدون پوشه»',
  byFolder[byFolder.length - 1].items.filter((i) => i.kind === 'conversation').map((i) => i.id),
  ['c1', 'c2'],
)
check(
  'گروه‌بندی پوشه ⇒ گروه‌های پوشه‌دار الفبایی و قبل از «بدون پوشه»',
  byFolder.map((g) => g.label),
  // `shortenCwd` مسیرِ ≤۳۶ نویسه را دست‌نخورده برمی‌گرداند؛ کوتاه‌شدن فقط
  // برای مسیرهای بلندتر است (همان تابعِ موجود، نسخه‌ی دوم ساخته نشد).
  ['/home/saeed/projects/aatilis_ops', '/home/saeed/projects/atlas-platform', NO_FOLDER_LABEL],
)

const byEnv = buildRailGroups(all, filter({ groupBy: 'env' }), NOW)
check(
  'گروه‌بندی ایستگاه ⇒ الفبایی، «نامشخص» آخر',
  byEnv.map((g) => g.label),
  ['saeed', 'zeynali', UNKNOWN_ENV_LABEL],
)
// گفتگوی بی `model` ⇒ «نامشخص»، آخر
const byEnvAll = buildRailGroups(all, filter({ groupBy: 'env', showFinished: true }), NOW)
check('ایستگاهِ نامشخص آخرین گروه است', byEnvAll[byEnvAll.length - 1].label, UNKNOWN_ENV_LABEL)

/* ── ۴. فیلترِ «سشن‌های پایان‌یافته» ─────────────────────────────────── */

const offIds = buildRailGroups(sessionItems, filter(), NOW)[0].items.map((i) => i.id)
check('خاموش ⇒ done/stopped نیستند', [offIds.includes('s3'), offIds.includes('s4')], [false, false])
check('خاموش ⇒ blocked هست', offIds.includes('s1'), true)
check('خاموش ⇒ idle (خاکستری ولی پایان‌نیافته) هست', offIds.includes('s5'), true)
const onIds = buildRailGroups(sessionItems, filter({ showFinished: true }), NOW)[0].items.map((i) => i.id)
check('روشن ⇒ هر ۶ سشن', onIds.length, 6)

check(
  'نمایشِ گفتگوها خاموش ⇒ هیچ گفتگویی',
  buildRailGroups(all, filter({ showConversations: false }), NOW)[0].items.some((i) => i.kind === 'conversation'),
  false,
)
check(
  'نمایشِ سشن‌ها خاموش ⇒ هیچ سشنی',
  buildRailGroups(all, filter({ showSessions: false }), NOW)[0].items.some((i) => i.kind === 'session'),
  false,
)

/* ── ۵. جست‌وجوی فارسی ───────────────────────────────────────────────── */

check('جست‌وجوی فارسی روی نام سشن', buildRailGroups(all, filter({ search: 'کارسپاری' }), NOW)[0].items.map((i) => i.id), ['s1'])
// همان واژه با «ي» و «ك» ی عربی باید هم پیدا شود
check('جست‌وجو با ي/ك عربی هم پیدا می‌کند', matchesSearch(sessionToRailItem(sessionRow({ id: 'x', name: 'کارسپاری' })), 'كارسپاري'), true)
check('نیم‌فاصله در جست‌وجو', matchesSearch(sessionToRailItem(sessionRow({ id: 'x', name: 'سشن‌های پس‌زمینه' })), 'سشن های'), true)
check('جست‌وجو روی مسیر پوشه', buildRailGroups(all, filter({ search: 'aatilis_ops' }), NOW)[0].items.map((i) => i.id), ['s1'])
check('جست‌وجوی بی‌نتیجه ⇒ هیچ گروهی', buildRailGroups(all, filter({ search: 'هیچستان' }), NOW).length, 0)
check('ارقام فارسی یکسان‌سازی می‌شوند', normalizeFa('۱۲۳'), '123')

/* ── ۶. مرتب‌سازی ─────────────────────────────────────────────────────── */

const recent = buildRailGroups(all, filter({ showFinished: true }), NOW)[0].items
check('مرتب‌سازی «آخرین به‌روزرسانی» ⇒ تازه‌ترین اول', recent[0].id, 'c1')
const byName = buildRailGroups(all, filter({ sortBy: 'name', showFinished: true }), NOW)[0].items
check('مرتب‌سازی «نام» پایدار و الفبایی', byName.length === recent.length && byName[0].title.localeCompare(byName[1].title, 'fa') <= 0, true)

/* ── ۷. کلیدِ پایدارِ ردیف ────────────────────────────────────────────── */

check('کلیدِ گفتگو', railItemKey(convItems[0]), 'conv:c1')
check('کلیدِ سشن', railItemKey(sessionItems[0]), 'sess:zeynali:s1')

/* ── ۸. حالتِ خراب در localStorage ⇒ برگشتِ بی‌صدا ───────────────────── */

check('JSON خراب ⇒ پیش‌فرض', parseRailFilter('{{{'), DEFAULT_RAIL_FILTER)
check('null ⇒ پیش‌فرض', parseRailFilter(null), DEFAULT_RAIL_FILTER)
check('مقدارِ ناشناخته ⇒ پیش‌فرضِ همان کلید', parseRailFilter({ groupBy: 'phase-of-moon' }).groupBy, 'none')
check('نوعِ غلط ⇒ پیش‌فرضِ همان کلید', parseRailFilter({ showFinished: 'yes' }).showFinished, false)
check('کلیدهای درست حفظ می‌شوند', parseRailFilter(JSON.stringify({ groupBy: 'env', sortBy: 'name', showFinished: true })), {
  groupBy: 'env',
  sortBy: 'name',
  showConversations: true,
  showSessions: true,
  showFinished: true,
  search: '',
})

/* ── ۹. کارت ۵۱ — گروه‌بندی «نوع»، اتحادِ فهرست، و parseRailFilter ──── */

// ۹-الف: groupBy: 'kind' ⇒ دقیقاً دو گروه با ترتیبِ ثابت (گفتگو پیش از سشن)
const byKind = buildRailGroups(all, filter({ groupBy: 'kind' }), NOW)
check('گروه‌بندی «نوع» ⇒ دقیقاً دو گروه', byKind.length, 2)
check('گروه‌بندی «نوع» ⇒ گروه اول گفتگوها', byKind[0].label, RAIL_KIND_LABEL.conversation)
check('گروه‌بندی «نوع» ⇒ گروه دوم سشن‌ها', byKind[1].label, RAIL_KIND_LABEL.session)
check('گروه‌بندی «نوع» ⇒ فقط گفتگوها در گروه اول', byKind[0].items.every((i) => i.kind === 'conversation'), true)
check('گروه‌بندی «نوع» ⇒ فقط سشن‌ها در گروه دوم', byKind[1].items.every((i) => i.kind === 'session'), true)

// ۹-ب: اتحادِ دو فهرست با sortBy: 'recent' ⇒ ردیف‌ها بر اساس زمان درهم هستند
// (نه اول همه‌ی گفتگوها) — c1 تازه‌ترین است، بعد سشن‌ها که زودتر از c2 شروع کردند.
const unionRecent = buildRailGroups(all, filter({ showFinished: true }), NOW)
check('اتحادِ دو فهرست ⇒ یک گروهِ بی‌برچسب', unionRecent.length, 1)
const unionItems = unionRecent[0].items
check('اتحادِ دو فهرست ⇒ c1 (تازه‌ترین گفتگو) اول', unionItems[0].id, 'c1')
// s1..s2 و s5..s6 در startedAt = NOW - 30min هستند؛ c2 در TEHRAN_MIDNIGHT - 1min (دیروز)
// پس اگر مرتب‌سازی درست باشد، c2 بعد از سشن‌ها می‌آید
const c2Index = unionItems.findIndex((i) => i.id === 'c2')
const firstSessionIndex = unionItems.findIndex((i) => i.kind === 'session')
check('اتحادِ دو فهرست ⇒ سشن‌ها قبل از گفتگوی دیروز', firstSessionIndex < c2Index, true)

// ۹-ج: showSessions: false ⇒ هیچ آیتمِ kind:'session' نباشد
const noSessions = buildRailGroups(all, filter({ showSessions: false }), NOW)
check('showSessions: false ⇒ هیچ سشنی در نتیجه نیست',
  noSessions.flatMap((g) => g.items).every((i) => i.kind !== 'session'), true)

// ۹-د: parseRailFilter با مقدارِ تازه و مقدارِ ناشناخته
check('parseRailFilter({ groupBy: kind }) ⇒ kind', parseRailFilter({ groupBy: 'kind' }).groupBy, 'kind')
check('parseRailFilter({ groupBy: xx }) ⇒ پیش‌فرض', parseRailFilter({ groupBy: 'xx' }).groupBy, 'none')

/* ── خروج ─────────────────────────────────────────────────────────────── */

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed\n`)
  process.exit(1)
}
process.stdout.write('\nall checks passed\n')
