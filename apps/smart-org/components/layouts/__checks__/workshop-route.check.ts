/**
 * Plain check script — run with:
 *   npx tsx apps/smart-org/components/layouts/__checks__/workshop-route.check.ts
 *
 * کارت ۵۲ / م‌۱: `isWorkshopRoute` تنها شرطی است که سایدبار و هدرِ دمو۱ را
 * برمی‌دارد. اگر این تابع یک مسیر را اشتباه `true` بدهد، آن صفحه بی‌منو
 * می‌شود؛ اگر اشتباه `false` بدهد، کارگاه دو منو می‌گیرد. هر دو حالت را
 * اینجا می‌بندیم.
 *
 * Exits 1 on any failure, 0 on all pass.
 */
import { isWorkshopRoute, WORKSHOP_ROOT } from '../workshop-route'

let failures = 0
let total = 0

function check(pathname: string, want: boolean) {
  total++
  const got = isWorkshopRoute(pathname)
  if (got === want) {
    process.stdout.write(`ok   ${JSON.stringify(pathname)} → ${got}\n`)
  } else {
    process.stderr.write(`FAIL ${JSON.stringify(pathname)}: got ${got}, want ${want}\n`)
    failures++
  }
}

// ── کارگاه ───────────────────────────────────────────────────────────────
check('/dashboard/chat', true)
check('/dashboard/chat/abc', true)
check('/dashboard/chat/', true)
check('/dashboard/chat/abc/def', true)

// ── پوسته‌ی دمو۱ (سایدبار + هدر) ─────────────────────────────────────────
check('/dashboard', false)
check('/dashboard/settings', false)
check('/dashboard/console', false)
// 🔴 مرزِ قطعه، نه پیشوندِ رشته‌ای:
check('/dashboard/chatters', false)
check('/dashboard/overview', false)
check('/dashboard/users', false)

// ── ورودی‌های مرزی ───────────────────────────────────────────────────────
check('', false)
check('/', false)
check('/chat', false)

if (WORKSHOP_ROOT !== '/dashboard/chat') {
  process.stderr.write(`FAIL WORKSHOP_ROOT drifted: ${WORKSHOP_ROOT}\n`)
  failures++
  total++
}

process.stdout.write(`\n${total - failures}/${total} checks passed\n`)
process.exit(failures === 0 ? 0 : 1)
