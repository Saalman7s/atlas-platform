import { Client, check, results, sql } from './lib.mjs'
import { P } from './setup.mjs'
const admin = new Client('admin')
await admin.signIn('password', { identifier: 'saeed@aatilis.ir', password: '123456' })
const list = await admin.req('GET', '/api/shares/purchases?status=AWAITING_APPROVAL')
const rows = list.json?.data?.items ?? []
check('1/2', 'مدیر: صف «در انتظار تأیید» = ۲ خرید (A و B)', rows.length === 2, `HTTP ${list.status} n=${rows.length}`)
for (const r of rows) {
  const a = await admin.req('POST', `/api/shares/purchases/${r.id}/approve`, {})
  check('1/2', `مدیر: تأیید خرید ${r.quantity} سهمی`, a.status === 200, `HTTP ${a.status} ${a.json?.error ?? ''}`)
}
for (const [k, sc, want] of [['A', '1', 20], ['B', '2', 20], ['C', '3', 20], ['D', '4', 30]]) {
  const [q, num] = sql(`select s.quantity, coalesce(s."membershipNumber"::text,'-') from "Share" s join "Personnel" p on p.id=s."personnelId" where p."nationalCode"='${P[k].nc}'`).split('|')
  check(sc, `${k}: موجودی نهایی = ${want}`, Number(q) === want, `موجودی ${q}، شماره‌ی عضویت ${num === '-' ? 'ندارد' : 'دارد'}`)
}
const stats = await admin.req('GET', '/api/shares/stats')
check('5', 'گزارش شمارش (/api/shares/stats)', stats.status === 200, JSON.stringify(stats.json?.data ?? stats.json).slice(0, 300))
console.log(`${results.filter((r) => r.ok).length}/${results.length} ✅`)
