// ETB-M5 کارت ۲ — مهلت ثبت‌نام/خرید قابل تنظیم در تنظیمات سامانه
// داده‌ی ساختگی فقط؛ تنظیمات را در پایان به پیش‌فرض بر می‌گرداند.
import { Client, check, results, sql } from './lib.mjs'
import { P } from './setup.mjs'
import { createRequire } from 'node:module'
const require = createRequire(new URL('../../package.json', import.meta.url))
const XLSX = require('xlsx')

// ── محاسبه‌ی تاریخ دیروز و امروز به وقت تهران (TZ-ایمن) ──────────────────
// تهران UTC+3:30 = 12600 ثانیه جلو
const nowTehranMs = Date.now() + 12600 * 1000
const nowTehran = new Date(nowTehranMs)
const isoDate = (d) =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
const todayStr = isoDate(nowTehran)
const yesterdayDate = new Date(nowTehran)
yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1)
const yesterdayStr = isoDate(yesterdayDate)

// ── ورود مدیر ─────────────────────────────────────────────────────────────
const admin = new Client('admin-deadline')
const adminUser = await admin.signIn('password', { identifier: 'saeed@aatilis.ir', password: '123456' })
check('D', 'ورود مدیر', adminUser?.role === 'SUPER_ADMIN', adminUser?.role)

// وضعیت اولیه‌ی endpoint عمومی (بی مهلت)
const statusBefore = await admin.req('GET', '/api/auth/enrollment-status')
check('D', 'GET /api/auth/enrollment-status بی مهلت → هر دو false', !statusBefore.json?.registrationClosed && !statusBefore.json?.purchaseClosed, JSON.stringify(statusBefore.json))

// ── تنظیم دیروز + هر دو تیک ─────────────────────────────────────────────
const putClosed = await admin.req('PUT', '/api/settings', {
  settings: [
    { key: 'enrollment.deadlineDate', value: yesterdayStr },
    { key: 'enrollment.closeRegistration', value: 'true' },
    { key: 'enrollment.closePurchase', value: 'true' },
    { key: 'enrollment.closedMessage', value: 'مهلت آزمایشی تمام شد.' },
  ],
})
check('D', `تنظیم مهلت = ${yesterdayStr} + هر دو تیک روشن`, putClosed.status === 200, `HTTP ${putClosed.status}`)

// وضعیت عمومی پس از بستن
const statusClosed = await admin.req('GET', '/api/auth/enrollment-status')
check('D', 'endpoint عمومی → هر دو true و پیام درست', statusClosed.json?.registrationClosed && statusClosed.json?.purchaseClosed && statusClosed.json?.message === 'مهلت آزمایشی تمام شد.', JSON.stringify(statusClosed.json))

// ── ثبت‌نام پرسنل شاغل باید رد شود ──────────────────────────────────────
// OTP rate limit: در صورت لزوم OTP های قبلی را پاک می‌کنیم
sql(`delete from "OTP" where mobile like '0999000000%'`)

// مرحله‌ی ۱ (verify): باید ۴۰۳ + ENROLLMENT_CLOSED بگیریم
const vRes = await admin.req('POST', '/api/auth/personnel/verify', {
  mode: 'CODE',
  personnelCode: P.B.code,
  nationalCode: P.B.nc,
  firstName: P.B.first,
  lastName: P.B.last,
  mobile: P.B.mobile,
  birthDate: P.B.bd,
  consent: true,
})
check('D', 'ثبت‌نام پرسنل مرحله ۱ (verify) — باید ۴۰۳ ENROLLMENT_CLOSED', vRes.status === 403 && vRes.json?.code === 'ENROLLMENT_CLOSED', `HTTP ${vRes.status} code=${vRes.json?.code}`)

// مرحله‌ی ۲ (send-otp): بدون personnelId معتبر درخواست بزنیم — باید قبل از بررسی داده رد شود
const otpRes = await admin.req('POST', '/api/auth/personnel/send-otp', {
  personnelId: 'fake-id-deadline-test',
  mobile: P.B.mobile,
})
check('D', 'ثبت‌نام پرسنل مرحله ۲ (send-otp) — باید ۴۰۳ ENROLLMENT_CLOSED', otpRes.status === 403 && otpRes.json?.code === 'ENROLLMENT_CLOSED', `HTTP ${otpRes.status} code=${otpRes.json?.code}`)

// مرحله‌ی ۳ (register): باید قبل از اعتبارسنجی OTP رد شود
const regRes = await admin.req('POST', '/api/auth/personnel/register', {
  personnelId: 'fake-id',
  mobile: P.B.mobile,
  otpCode: '000000',
  password: 'Test-123456',
  nationalCode: P.B.nc,
  birthDate: P.B.bd,
})
check('D', 'ثبت‌نام پرسنل مرحله ۳ (register) — باید ۴۰۳ ENROLLMENT_CLOSED', regRes.status === 403 && regRes.json?.code === 'ENROLLMENT_CLOSED', `HTTP ${regRes.status} code=${regRes.json?.code}`)

// ── ثبت‌نام بازنشسته باید رد شود ─────────────────────────────────────────
const retiredCreateRes = await admin.req('POST', '/api/auth/personnel/retired/create', {
  firstName: 'آزمون',
  lastName: 'بازنشسته',
  nationalCode: '0099999991',
  mobile: '09999999991',
  birthDate: '1355/01/01',
  consent: true,
})
check('D', 'ثبت‌نام بازنشسته مرحله ۱ (retired/create) — باید ۴۰۳ ENROLLMENT_CLOSED', retiredCreateRes.status === 403 && retiredCreateRes.json?.code === 'ENROLLMENT_CLOSED', `HTTP ${retiredCreateRes.status} code=${retiredCreateRes.json?.code}`)

const retiredRegRes = await admin.req('POST', '/api/auth/personnel/retired/register', {
  personnelId: 'fake-id',
  mobile: '09999999991',
  otpCode: '000000',
  birthDate: '1355/01/01',
})
check('D', 'ثبت‌نام بازنشسته مرحله ۳ (retired/register) — باید ۴۰۳ ENROLLMENT_CLOSED', retiredRegRes.status === 403 && retiredRegRes.json?.code === 'ENROLLMENT_CLOSED', `HTTP ${retiredRegRes.status} code=${retiredRegRes.json?.code}`)

// ── خرید سهم توسط عضو باید رد شود ───────────────────────────────────────
// ورود به عنوان پرسنل B (از setup.mjs — باید قبلاً ثبت‌نام کرده باشد)
const memberB = new Client('member-B-deadline')
const s = await memberB.req('POST', '/api/auth/login-otp/send', { phone: P.B.mobile })
if (s.status === 200) {
  const code = sql(`select code from "OTP" where mobile='${P.B.mobile}' and "isUsed"=false order by "createdAt" desc limit 1`)
  const memberUser = await memberB.signIn('otp', { phone: P.B.mobile, code })
  check('D', 'ورود عضو B برای آزمایش خرید', memberUser?.role === 'PERSONNEL', memberUser?.role)

  const purchaseRes = await memberB.req('POST', '/api/shares/purchase', { quantity: 1 })
  check('D', 'خرید سهم جدید توسط عضو — باید ۴۰۳ ENROLLMENT_CLOSED', purchaseRes.status === 403 && purchaseRes.json?.code === 'ENROLLMENT_CLOSED', `HTTP ${purchaseRes.status} code=${purchaseRes.json?.code}`)
} else {
  check('D', 'ارسال OTP برای عضو B', false, `HTTP ${s.status} — آیا setup.mjs اجرا شده؟`)
  check('D', 'خرید سهم جدید توسط عضو — باید ۴۰۳ ENROLLMENT_CLOSED', false, 'رد شد به دلیل ورود ناموفق')
}

// ── عملیات‌های مدیر باید ادامه دهند (مستثنا از مهلت) ────────────────────
// تأیید خرید (آدرس با ID نامعتبر → ۴۰۴ نه ۴۰۳ مهلت)
const approveRes = await admin.req('POST', '/api/shares/purchases/nonexistent-id/approve', {})
check('D', 'تأیید مدیر — رد نشده با ENROLLMENT_CLOSED (۴۰۴ نه ۴۰۳)', approveRes.status !== 403 || approveRes.json?.code !== 'ENROLLMENT_CLOSED', `HTTP ${approveRes.status} code=${approveRes.json?.code}`)

// ورود دسته‌ای سهام (bulk-import) — مدیر باید بتواند اجرا کند
const rows = [['کد ملی', 'تعداد سهام'], [P.A.nc, 1]]
const wb = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'shares')
const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
const fd = new FormData()
fd.set('file', new Blob([buf]), 'test.xlsx')
fd.set('mappings', JSON.stringify({ 0: 'nationalCode', 1: 'quantity' }))
fd.set('startRow', '1')
const importRes = await admin.req('POST', '/api/shares/bulk-import', undefined, { form: fd })
check('D', 'ورود دسته‌ای سهام توسط مدیر — رد نشده با ENROLLMENT_CLOSED', importRes.status !== 403 || importRes.json?.code !== 'ENROLLMENT_CLOSED', `HTTP ${importRes.status}`)

// ── تیک‌ها خاموش → مجاز دوباره ──────────────────────────────────────────
const putTogglesOff = await admin.req('PUT', '/api/settings', {
  settings: [
    { key: 'enrollment.closeRegistration', value: 'false' },
    { key: 'enrollment.closePurchase', value: 'false' },
  ],
})
check('D', 'خاموش کردن هر دو تیک', putTogglesOff.status === 200, `HTTP ${putTogglesOff.status}`)

// verify باید مجاز باشد (یا دست‌کم رد نشود با ENROLLMENT_CLOSED)
const vAfterOff = await admin.req('POST', '/api/auth/personnel/verify', {
  mode: 'CODE', personnelCode: P.B.code, nationalCode: P.B.nc,
  firstName: P.B.first, lastName: P.B.last, mobile: P.B.mobile, birthDate: P.B.bd, consent: true,
})
check('D', 'پس از خاموش کردن تیک → verify رد نمی‌شود با ENROLLMENT_CLOSED', !(vAfterOff.status === 403 && vAfterOff.json?.code === 'ENROLLMENT_CLOSED'), `HTTP ${vAfterOff.status} code=${vAfterOff.json?.code}`)

// ── تاریخ = امروز → هنوز باز است ─────────────────────────────────────────
const putToday = await admin.req('PUT', '/api/settings', {
  settings: [
    { key: 'enrollment.deadlineDate', value: todayStr },
    { key: 'enrollment.closeRegistration', value: 'true' },
    { key: 'enrollment.closePurchase', value: 'true' },
  ],
})
check('D', `تنظیم تاریخ امروز (${todayStr}) + تیک روشن`, putToday.status === 200, `HTTP ${putToday.status}`)

const vToday = await admin.req('POST', '/api/auth/personnel/verify', {
  mode: 'CODE', personnelCode: P.B.code, nationalCode: P.B.nc,
  firstName: P.B.first, lastName: P.B.last, mobile: P.B.mobile, birthDate: P.B.bd, consent: true,
})
check('D', 'تاریخ = امروز → verify هنوز مجاز است (مهلت پایان امشب)', !(vToday.status === 403 && vToday.json?.code === 'ENROLLMENT_CLOSED'), `HTTP ${vToday.status} code=${vToday.json?.code}`)

const statusToday = await admin.req('GET', '/api/auth/enrollment-status')
check('D', 'endpoint عمومی: تاریخ امروز → هر دو false (هنوز باز)', !statusToday.json?.registrationClosed && !statusToday.json?.purchaseClosed, JSON.stringify(statusToday.json))

// ── بازگرداندن تنظیمات به پیش‌فرض ───────────────────────────────────────
const putRestore = await admin.req('PUT', '/api/settings', {
  settings: [
    { key: 'enrollment.deadlineDate', value: '' },
    { key: 'enrollment.closeRegistration', value: 'false' },
    { key: 'enrollment.closePurchase', value: 'false' },
    { key: 'enrollment.closedMessage', value: 'مهلت ثبت‌نام/خرید سهام به پایان رسیده است.' },
  ],
})
check('D', 'بازگرداندن تنظیمات به پیش‌فرض', putRestore.status === 200, `HTTP ${putRestore.status}`)

// پیام تأیید بازگشت
const statusFinal = await admin.req('GET', '/api/auth/enrollment-status')
check('D', 'وضعیت نهایی: بی مهلت → هر دو false', !statusFinal.json?.registrationClosed && !statusFinal.json?.purchaseClosed, JSON.stringify(statusFinal.json))

// ── خلاصه ─────────────────────────────────────────────────────────────────
const pass = results.filter((r) => r.ok).length
const total = results.length
console.log(`\n${pass}/${total} تست مهلت ثبت‌نام/خرید`)
if (pass < total) process.exit(1)
