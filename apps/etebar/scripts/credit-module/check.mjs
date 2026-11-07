// ETB-M8 / credit-module-toggle card 07 — integrated browser verification (dev, mock KYC).
// Usage: BASE=http://localhost:4100 node apps/etebar/scripts/credit-module/check.mjs
// Fixtures (found by SQL, see 07-VERIFY-RESULT.md): SUPER_ADMIN saeed, ADMIN = temp-promoted member 09990000006, member 09990000001.
import { Client, check, results, sql } from '../e2e-phase-a/lib.mjs'
import { BASE, launch, uiLogin, sleep } from '../landing-session/_pw.mjs'

const SUPER = { phone: '09154290363', pw: '123456' }
const ADMIN = { phone: '09990000006', pw: 'Test-123456' }
const MEMBER = { phone: '09990000001', pw: 'Test-123456' }
const SOON = 'این بخش به‌زودی در دسترس قرار می‌گیرد'
const SEGS = ['credits', 'purchase-requests', 'introductions', 'introduction-requests', 'installments', 'settlements', 'suppliers', 'contracts', 'promotions']
const APIS = ['/api/personnel/me/credit-summary', '/api/purchase-requests/active', '/api/purchase-requests', '/api/introduction-requests', '/api/credits']
const MENU = ['اعتبارات', 'خریدهای اعتباری', 'معرفی‌نامه‌ها', 'اقساط', 'تسویه حساب', 'فروشگاه‌ها', 'قراردادها', 'تبلیغات']
const setKey = (v) => sql(`update "SystemSetting" set value='${v}' where key='creditModule.enabled'`)

const browser = await launch()

async function pages(ctx, expectSoon) {
  const bad = []
  for (const s of SEGS) {
    const page = await ctx.newPage()
    const res = await page.goto(`${BASE}/dashboard/${s}`)
    await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
    await sleep(500)
    const text = await page.innerText('body')
    const soon = text.includes(SOON)
    const en = /Coming soon/i.test(text)
    const st = res?.status()
    if (st !== 200 || (expectSoon ? !soon || en : soon) || page.url().includes('/login')) bad.push(`${s}:${st}:${soon ? 'soon' : 'real'}${en ? '+EN' : ''}`)
    await page.close()
  }
  return bad
}

async function sidebar(ctx) {
  const page = await ctx.newPage()
  await page.goto(`${BASE}/dashboard/overview`)
  await page.waitForSelector('[data-slot="accordion-menu-title"]', { timeout: 30000 })
  await sleep(1500)
  const out = await page.evaluate((titles) => {
    const r = {}
    for (const el of document.querySelectorAll('[data-slot="accordion-menu-title"]')) {
      const t = el.textContent.trim()
      if (!titles.includes(t)) continue
      const row = el.parentElement
      r[t] = { badge: row.textContent.includes('به زودی'), href: !!(row.closest('a') || row.querySelector('a') || el.closest('a')) }
    }
    return r
  }, MENU)
  await page.close()
  return out
}

async function apis(client) {
  const out = {}
  for (const a of APIS) {
    const r = await client.req('GET', a)
    out[a] = { st: r.status, dis: JSON.stringify(r.json).includes('CREDIT_MODULE_DISABLED') }
  }
  return out
}

const orig = sql(`select value from "SystemSetting" where key='creditModule.enabled'`)
const origRole = sql(`select role from "User" where phone='${ADMIN.phone}'`)
console.log(`orig creditModule.enabled=${orig} ADMIN-fixture orig role=${origRole} (window start ${new Date().toISOString()})`)
try {
  sql(`update "User" set role='ADMIN' where phone='${ADMIN.phone}'`)
  const cA = new Client('admin'), cS = new Client('super')
  const uA = await cA.signIn('password', { identifier: ADMIN.phone, password: ADMIN.pw })
  const uS = await cS.signIn('password', { identifier: SUPER.phone, password: SUPER.pw })
  check(0, 'fixtures sign in', uA?.role === 'ADMIN' && uS?.role === 'SUPER_ADMIN', `${uA?.role}/${uS?.role}`)
  const ctxA = await browser.newContext(), ctxS = await browser.newContext(), ctxM = await browser.newContext()
  const l1 = await uiLogin(ctxA, ADMIN.phone, ADMIN.pw)
  const l2 = await uiLogin(ctxS, SUPER.phone, SUPER.pw)
  const l3 = await uiLogin(ctxM, MEMBER.phone, MEMBER.pw)
  check(0, 'UI login ADMIN/SUPER/member', l1 && l2 && l3, `${l1}/${l2}/${l3}`)

  setKey('false')
  let bad = await pages(ctxA, true)
  check(1, 'OFF · ADMIN · 9 credit segments (6 + suppliers/contracts/promotions): 200 + Persian soon text, no EN', bad.length === 0, bad.join(' ') || `${SEGS.length}/${SEGS.length}`)
  bad = await pages(ctxS, false)
  check(2, 'OFF · SUPER_ADMIN · segments: 200 + real content (no soon text)', bad.length === 0, bad.join(' ') || `${SEGS.length}/${SEGS.length}`)
  let sb = await sidebar(ctxA)
  let badSb = MENU.filter((t) => !sb[t] || !sb[t].badge || sb[t].href)
  check(3, 'OFF · ADMIN · sidebar items badge «به زودی» and no href', badSb.length === 0, `bad=${badSb.join(',')} ${JSON.stringify(sb)}`)
  sb = await sidebar(ctxS)
  badSb = MENU.filter((t) => !sb[t] || sb[t].badge || !sb[t].href)
  check(4, 'OFF · SUPER_ADMIN · sidebar items no badge and href', badSb.length === 0, `bad=${badSb.join(',')} ${JSON.stringify(sb)}`)
  let a = await apis(cA)
  check(5, 'OFF · ADMIN · 5 APIs 403 + CREDIT_MODULE_DISABLED', APIS.every((p) => a[p].st === 403 && a[p].dis), JSON.stringify(a))
  a = await apis(cS)
  check(6, 'OFF · SUPER_ADMIN · 5 APIs no CREDIT_MODULE_DISABLED', APIS.every((p) => !a[p].dis), JSON.stringify(a))

  const land = async () => {
    const p = await ctxM.newPage()
    await p.goto(BASE + '/')
    await p.waitForFunction(() => document.body.innerText.includes('گرامی'), null, { timeout: 30000 }).catch(() => {})
    await sleep(800)
    return p
  }
  let p = await land()
  const soonEl = p.locator('[data-atlas-session-slot="session"] span[aria-disabled="true"]').filter({ hasText: 'سامانه اعتبار — به‌زودی' }).first()
  const vis = await soonEl.isVisible().catch(() => false)
  const url0 = p.url()
  if (vis) await soonEl.click({ force: true }).catch(() => {})
  await sleep(700)
  const tag = vis ? await soonEl.evaluate((e) => e.tagName) : 'none'
  check(8, 'OFF · member · landing third button «سامانه اعتبار — به‌زودی» aria-disabled, click does not navigate', vis && p.url() === url0 && tag === 'SPAN', `visible=${vis} tag=${tag} url=${p.url()}`)
  await p.close()

  setKey('true')
  const ctxA2 = await browser.newContext()
  await uiLogin(ctxA2, ADMIN.phone, ADMIN.pw)
  bad = await pages(ctxA2, false)
  a = await apis(cA)
  check(7, 'ON · ADMIN · 9 segments real content + 5 APIs no 403/CREDIT_MODULE_DISABLED', bad.length === 0 && APIS.every((p2) => !a[p2].dis && a[p2].st !== 403), `pages:${bad.join(' ') || 'ok'} apis:${JSON.stringify(a)}`)
  p = await land()
  const links = await p.locator('[data-atlas-session-slot="session"] a').evaluateAll((as) => as.map((x) => `${x.textContent.trim()}→${x.getAttribute('href')}`))
  const credit = links.find((l) => /اعتبار|اقساط/.test(l) && !l.startsWith('ورود'))
  check(9, 'ON · member · third button is one of the 4 /7 labels with href', !!credit, `${credit} | links=${links.join(' ; ')} (fixture has no CreditRequest so action=REQUEST; other 3 actions not built: precondition absent)`)
  await p.close()
  const cM = new Client('m2')
  await cM.signIn('password', { identifier: MEMBER.phone, password: MEMBER.pw })
  const r = await cM.req('GET', '/api/session/landing')
  const body = JSON.stringify(r.json)
  check(10, 'no credit numbers in landing endpoint', r.status === 200 && !/availableCredit|monthlyLimit|currentDebt/.test(body), `HTTP ${r.status} ${body.slice(0, 200)}`)
} finally {
  setKey(orig)
  sql(`update "User" set role='${origRole}' where phone='${ADMIN.phone}'`)
  console.log(`restored creditModule.enabled=${sql(`select value from "SystemSetting" where key='creditModule.enabled'`)} role=${sql(`select role from "User" where phone='${ADMIN.phone}'`)} (window end ${new Date().toISOString()})`)
  await browser.close()
}
const fails = results.filter((x) => !x.ok).length
console.log(`SUMMARY pass=${results.length - fails} fail=${fails}`)
process.exit(fails ? 1 : 0)
