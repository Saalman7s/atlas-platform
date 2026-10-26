import { check, sql } from './lib.mjs'
import { signIn } from './flow.mjs'
const c = await signIn('B', 'S')
const r = await c.req('POST', '/api/personnel', { firstName: 'نفوذ', lastName: 'آزمایشی', personnelCode: 'T9999' })
check('S', 'پرسنل عادی نباید بتواند پرسنل بسازد (POST /api/personnel)', r.status === 401 || r.status === 403, `HTTP ${r.status}`)
const l = await c.req('GET', '/api/personnel?limit=5')
check('S', 'پرسنل عادی نباید فهرست پرسنل را ببیند (GET /api/personnel)', l.status === 401 || l.status === 403, `HTTP ${l.status}`)
sql(`delete from "Personnel" where "personnelCode"='T9999'`)
