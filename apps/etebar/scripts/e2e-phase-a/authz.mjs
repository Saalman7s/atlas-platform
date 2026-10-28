// ETB-M5 (API_AUTHZ_PERSONNEL) — نشست یک PERSONNEL باید 403/401 روی API مدیریتی بگیرد و 200 روی
// self-service؛ نشست مدیر باید 200 روی چند GET مدیریتی نماینده بگیرد (کنترل منفی/مثبت).
import { check, sql } from './lib.mjs'
import { signIn } from './flow.mjs'
import { Client } from './lib.mjs'

const c = await signIn('B', 'S')

// ── ساخت/نفوذ ──────────────────────────────────────────────────────────────
const r = await c.req('POST', '/api/personnel', { firstName: 'نفوذ', lastName: 'آزمایشی', personnelCode: 'T9999' })
check('S', 'پرسنل عادی نباید بتواند پرسنل بسازد (POST /api/personnel)', r.status === 401 || r.status === 403, `HTTP ${r.status}`)
const l = await c.req('GET', '/api/personnel?limit=5')
check('S', 'پرسنل عادی نباید فهرست پرسنل را ببیند (GET /api/personnel)', l.status === 401 || l.status === 403, `HTTP ${l.status}`)
sql(`delete from "Personnel" where "personnelCode"='T9999'`)

// ── ۴۰۳/۴۰۱ روی routeهای مدیریتی (نماینده‌ی هر کلاس) ───────────────────────
const managementChecks = [
  ['GET', '/api/personnel?limit=5', 'فهرست پرسنل'],
  ['GET', `/api/personnel/${(sql(`select id from "Personnel" where mobile='09990000001'`))}`, 'جزئیات پرسنل دیگری'],
  ['POST', '/api/personnel/bulk-import', 'ورود دسته‌ای پرسنل'],
  ['GET', '/api/personnel/roster-import', 'تاریخچه‌ی ورود لیست کارکنان'],
  ['GET', '/api/users?limit=5', 'فهرست کاربران سامانه'],
  ['GET', '/api/contracts?limit=5', 'فهرست قراردادها'],
  ['GET', '/api/credits?limit=5', 'فهرست اعتبارات'],
  ['GET', '/api/installments?limit=5', 'فهرست اقساط'],
  ['GET', '/api/expenses?limit=5', 'فهرست هزینه‌ها'],
  ['GET', '/api/expenses/stats', 'آمار هزینه‌ها'],
  ['GET', '/api/revenues?limit=5', 'فهرست درآمدها'],
  ['GET', '/api/logs', 'گزارش فعالیت‌ها'],
  ['GET', '/api/import-logs?limit=5', 'گزارش ورودی‌ها'],
  ['GET', '/api/settings', 'تنظیمات سامانه'],
  ['POST', '/api/suppliers', 'ساخت فروشگاه جدید'],
  ['GET', '/api/organizations', 'فهرست سازمان‌ها (چندتناتی)'],
  ['GET', '/api/shares?limit=5', 'فهرست سهام (مدیریتی)'],
  ['POST', '/api/shares/bulk-import', 'ورود دسته‌ای سهام (مدیریتی)'],
  ['GET', '/api/debug/import-log', 'دیباگ آخرین ورود (بدون فیلتر سازمان)'],
  ['GET', '/api/promotions?limit=5', 'فهرست تبلیغات'],
  ['GET', '/api/profit-loss', 'گزارش سود/زیان'],
  ['GET', '/api/dashboard', 'داشبورد مدیریتی (KPI سازمانی)'],
]
for (const [method, path, label] of managementChecks) {
  const res = await c.req(method, path, method === 'POST' ? {} : undefined)
  check('S', `پرسنل عادی نباید «${label}» را ببیند/تغییر دهد (${method} ${path})`, res.status === 401 || res.status === 403, `HTTP ${res.status}`)
}

// ── فایل پرسنل دیگری (باکت personnel، کارت ETB-M5 + ROADMAP «اولویت ۱») ────
const otherFileUrl = sql(`select "idBookletImageUrl" from "Personnel" where mobile='09990000001'`)
if (otherFileUrl && otherFileUrl !== '') {
  const f = await c.req('GET', otherFileUrl, undefined, { raw: true })
  check('S', 'پرسنل عادی نباید سند هویتی پرسنل دیگری را از /api/files بگیرد', f.status === 403, `HTTP ${f.status}`)
} else {
  check('S', 'پرسنل عادی نباید سند هویتی پرسنل دیگری را از /api/files بگیرد', false, 'رکورد پرسنل A بدون idBookletImageUrl — تست رد شد، نه گذشت')
}

// ── self-service باید ۲۰۰ بماند ─────────────────────────────────────────────
const selfServiceChecks = [
  ['GET', '/api/auth/me', 'پروفایل نشست خودش'],
  ['GET', '/api/personnel/me', 'پروفایل پرسنلی خودش'],
  ['GET', '/api/shares/me', 'سهام خودش'],
  ['GET', '/api/notifications', 'اعلان‌های خودش'],
]
for (const [method, path, label] of selfServiceChecks) {
  const res = await c.req(method, path)
  check('S', `پرسنل عادی باید «${label}» را ببیند (${method} ${path})`, res.status === 200, `HTTP ${res.status}`)
}

// ── صفحات server-side که مستقیم از DB می‌خوانند (ETB-M5 کارت 1b) ─────────────
// PERSONNEL باید ریدایرکت بگیرد. app/dashboard/loading.tsx صفحه را stream می‌کند ⇒ هدر ۲۰۰ پیش از
// اجرای صفحه رفته و redirect() به‌صورت NEXT_REDIRECT داخل بدنه می‌آید (ریدایرکت سمت کاربر)؛
// پس معیار: 30x، یا ۲۰۰ با NEXT_REDIRECT و بی هیچ مبلغ «ریال» (داده‌ای در HTML نیست).
const gatedPages = [
  ['/dashboard/revenues', 'صفحه‌ی درآمدها'],
  ['/dashboard/contracts/report', 'گزارش قراردادها'],
  ['/dashboard/credits/report', 'گزارش درخواست‌های اعتبار'],
  ['/dashboard/reports/financial', 'گزارش مالی'],
]
for (const [path, label] of gatedPages) {
  const res = await c.req('GET', path, undefined, { raw: true })
  const html = await res.text()
  const redirected = [302, 303, 307].includes(res.status) || (res.status === 200 && html.includes('NEXT_REDIRECT') && !html.includes('ریال'))
  check('S', `پرسنل عادی نباید «${label}» (${path}) را ببیند — باید ریدایرکت شود`, redirected, `HTTP ${res.status}`)
}

// ── نشست مدیر: چند GET مدیریتی نماینده باید همچنان ۲۰۰ بدهد ────────────────
const admin = new Client('admin-authz')
const adminUser = await admin.signIn('password', { identifier: 'saeed@aatilis.ir', password: '123456' })
check('S', 'ورود مدیر (کنترل مثبت)', adminUser?.role === 'SUPER_ADMIN', adminUser?.role)
const adminChecks = [
  ['GET', '/api/personnel?limit=5', 'فهرست پرسنل'],
  ['GET', '/api/credits?limit=5', 'فهرست اعتبارات'],
  ['GET', '/api/contracts?limit=5', 'فهرست قراردادها'],
  ['GET', '/api/suppliers?limit=5', 'فهرست فروشگاه‌ها'],
]
for (const [method, path, label] of adminChecks) {
  const res = await admin.req(method, path)
  check('S', `مدیر باید «${label}» را ببیند (${method} ${path})`, res.status === 200, `HTTP ${res.status}`)
}

// ── صفحات gated: مدیر باید 200 بگیرد ────────────────────────────────────────
for (const [path, label] of gatedPages) {
  const res = await admin.req('GET', path)
  check('S', `مدیر باید «${label}» (${path}) را ببیند — 200`, res.status === 200, `HTTP ${res.status}`)
}
