/**
 * کارت SMO-M33/1 — چک خالصِ `compactSessionTitle`.
 * اجرا از ریشه‌ی مخزن:
 *   npx tsx apps/smart-org/app/dashboard/console/components/__checks__/compact-session-title.check.ts
 * یا از `apps/smart-org`:
 *   ../../node_modules/.bin/tsx app/dashboard/console/components/__checks__/compact-session-title.check.ts
 *
 * exit 1 روی هر شکست، exit 0 روی همه‌پاس.
 */
import { compactSessionTitle } from '../../types'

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

// ── نمونه‌های واقعی از سشن‌های مدیر ───────────────────────────────────────

check(
  'BRD-M9 با پیشوند مدیر — ',
  compactSessionTitle('مدیر — برند / کاتالوگ وارش، برای منشی (BRD-M9)'),
  { code: 'BRD-M9', title: 'برند / کاتالوگ وارش، برای منشی' },
)

check(
  'SMO-M33 با پیشوند مدیر — ',
  compactSessionTitle('مدیر — سازمان هوشمند (SMO-M33)'),
  { code: 'SMO-M33', title: 'سازمان هوشمند' },
)

check(
  'BZR-M19',
  compactSessionTitle('مدیر — بازار / فاز ۱ (BZR-M19)'),
  { code: 'BZR-M19', title: 'بازار / فاز ۱' },
)

check(
  'ONB-M1',
  compactSessionTitle('مدیر — استقرار (ONB-M1)'),
  { code: 'ONB-M1', title: 'استقرار' },
)

check(
  'CORE-M59',
  compactSessionTitle('مدیر — هسته / دیتابیس (CORE-M59)'),
  { code: 'CORE-M59', title: 'هسته / دیتابیس' },
)

// پیشوند با خط‌تیره‌ی معمولی (مدیر -)
check(
  'پیشوند مدیر - با خط‌تیره‌ی معمولی',
  compactSessionTitle('مدیر - بازار (BZR-M5)'),
  { code: 'BZR-M5', title: 'بازار' },
)

// بدون کد — نام بدون تغییر برمی‌گردد
check(
  'نام بدون کد',
  compactSessionTitle('سشن آزمایشی بدون کد'),
  { code: null, title: 'سشن آزمایشی بدون کد' },
)

// نام خالی
check(
  'رشته‌ی خالی',
  compactSessionTitle(''),
  { code: null, title: '' },
)

// نام بدون پیشوند مدیر — کد باید استخراج شود، تیتر همان متن
check(
  'کد بدون پیشوند مدیر',
  compactSessionTitle('کارگر — ریل چپ (SMO-M33)'),
  { code: 'SMO-M33', title: 'کارگر — ریل چپ' },
)

// پرانتز تقلبی که به الگو نمی‌خورد — نباید استخراج شود
check(
  'پرانتز تقلبی (lowercase)',
  compactSessionTitle('سشن تست (abc-def)'),
  { code: null, title: 'سشن تست (abc-def)' },
)

check(
  'پرانتز تقلبی (عدد صرف)',
  compactSessionTitle('سشن تست (123)'),
  { code: null, title: 'سشن تست (123)' },
)

// ── خروج ──────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed\n`)
  process.exit(1)
}
process.stdout.write('\nall checks passed\n')
