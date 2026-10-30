// Phase A setup: admin settings + synthetic roster + share import with doubling (group A / non-buyer / >20)
import { createRequire } from 'node:module'

import { Client, check, nationalCode, sql } from './lib.mjs'

const require = createRequire(new URL('../../package.json', import.meta.url))
const XLSX = require('xlsx')

// synthetic personas — prefix 99 avoids collision with mock table (001…)
export const P = {
  A: { first: 'آزمون', last: 'گروه‌الف', code: 'T9001', nc: nationalCode('990000001'), mobile: '09990000001', bd: '1365/05/10', prior: 5 },
  B: { first: 'آزمون', last: 'گروه‌ب', code: 'T9002', nc: nationalCode('990000002'), mobile: '09990000002', bd: '1370/02/20', prior: 0 },
  C: { first: 'آزمون', last: 'بی‌خرید', code: 'T9003', nc: nationalCode('990000003'), mobile: '09990000003', bd: '1360/11/01', prior: 10 },
  D: { first: 'آزمون', last: 'بالای‌بیست', code: 'T9004', nc: nationalCode('990000004'), mobile: '09990000004', bd: '1358/08/15', prior: 15 },
  K: { first: 'آزمون', last: 'شاهکار‌رد', code: 'T9005', nc: '0010000011', mobile: '09990000005', bd: '1370/01/01', prior: 0 },
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const admin = new Client('admin')
  const u = await admin.signIn('password', { identifier: 'saeed@aatilis.ir', password: '123456' })
  check('S0', 'ورود مدیر با رمز', !!u, u?.role)

  const g = await admin.req('GET', '/api/settings')
  check('S0', 'GET /api/settings (ensureSystemSettings)', g.status === 200, `ردیف‌ها: ${sql('select count(*) from "SystemSetting"')}`)
  const put = await admin.req('PUT', '/api/settings', {
    settings: [
      { key: 'identity_mode_share_purchase', value: 'enforce' },
      // registration-v2: ثبت‌نام همیشه enforce است (PACK.md تصمیم ۵) — identity_mode_registration بی‌اثر
      { key: 'registration.allowOffRoster', value: 'false' },
      { key: 'registration.offRosterApproval', value: 'ADMIN' },
    ],
  })
  check('S0', 'احراز خرید = enforce، خارج از فهرست خاموش، حالت تأیید = ADMIN', put.status === 200, `HTTP ${put.status}`)

  for (const [k, p] of Object.entries(process.env.SKIP_CREATE ? {} : P)) {
    const r = await admin.req('POST', '/api/personnel', {
      firstName: p.first, lastName: p.last, personnelCode: p.code, nationalCode: p.nc,
      employmentType: 'PERMANENT', employmentStatus: 'ACTIVE', status: 'ACTIVE',
    })
    check('S0', `ساخت پرسنل ${k}`, r.status === 201 || r.status === 200, `HTTP ${r.status} ${r.status >= 300 ? JSON.stringify(r.json).slice(0, 200) : ''}`)
  }

  // share import with «دو برابرسازی» — group A, non-buyer, >20
  const rows = [['کد ملی', 'تعداد سهام'], ...Object.values(P).filter((p) => p.prior > 0).map((p) => [p.nc, p.prior])]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'shares')
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  const fd = new FormData()
  fd.set('file', new Blob([buf]), 'shares.xlsx')
  fd.set('mappings', JSON.stringify({ 0: 'nationalCode', 1: 'quantity' }))
  fd.set('startRow', '1')
  fd.set('applyDividend', 'true')
  const imp = await admin.req('POST', '/api/shares/bulk-import', undefined, { form: fd })
  check('S0', 'ورود دسته‌ای سهام با دو برابرسازی', imp.status === 200, `HTTP ${imp.status} ${JSON.stringify(imp.json).slice(0, 300)}`)
  for (const k of ['A', 'C', 'D']) {
    const q = sql(`select s.quantity from "Share" s join "Personnel" p on p.id=s."personnelId" where p."nationalCode"='${P[k].nc}'`)
    check('S0', `سهام ${k} پس از دو برابرسازی = ${P[k].prior * 2}`, Number(q) === P[k].prior * 2, `مقدار: ${q}`)
  }
}
