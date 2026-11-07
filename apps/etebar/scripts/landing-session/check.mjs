// ETB-M8 / landing-session card 07 — integrated browser verification (dev, mock KYC; no next-start, see result doc).
// Usage: BASE=http://localhost:4100 node apps/etebar/scripts/landing-session/check.mjs
import { Client, check, results, sql } from '../e2e-phase-a/lib.mjs'
import { BASE, launch, uiLogin, sleep } from './_pw.mjs'

const SHARES = { phone: '09990000001', pw: 'Test-123456' }
const ZERO = { phone: '09990000006', pw: 'Test-123456' }
const ADMINNOP = { phone: '09154290363', pw: '123456' }
const EP = '/api/session/landing'
const NEG = /کامل نیست|سقف|باز نیست|به پایان رسیده|مهلت|ناقص|نمی‌توانید/
const KEYS = ['enrollment.closePurchase', 'enrollment.deadlineDate']
const get = (k) => sql(`select value from "SystemSetting" where key='${k}'`)
const put = (k, v) => sql(`update "SystemSetting" set value='${v}' where key='${k}'`)

const browser = await launch()

// open the landing page; return the page plus visible session-slot info once the greeting (or guest timeout) has settled
async function open(ctx, delayMs = 0, waitGreeting = true) {
  const page = await ctx.newPage()
  const reqs = []
  await page.route('**/api/session/landing', async (route) => {
    reqs.push(Date.now())
    if (delayMs) await sleep(delayMs)
    await route.continue()
  })
  await page.goto(BASE + '/')
  let pendingH = null
  if (delayMs) {
    await sleep(Math.min(delayMs - 500, 1200))
    pendingH = await slotHeights(page)
  }
  if (waitGreeting) await page.waitForFunction(() => document.body.innerText.includes('گرامی'), null, { timeout: 30000 }).catch(() => {})
  await sleep(1200)
  return { page, reqs, pendingH }
}

async function slotHeights(page) {
  return page.evaluate(() => [...document.querySelectorAll('[data-atlas-session-slot="session"]')].map((e) => Math.round(e.getBoundingClientRect().height)))
}

// text of the visible session slots only
async function sessionText(page) {
  return page.evaluate(() => [...document.querySelectorAll('[data-atlas-session-slot="session"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText).join(' | '))
}

async function guestVisible(page) {
  return page.evaluate(() => [...document.querySelectorAll('[data-atlas-session-slot="guest"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText).join(' | '))
}

const orig = {}
for (const k of KEYS) orig[k] = get(k)
console.log(`orig enrollment settings: ${JSON.stringify(orig)} (window start ${new Date().toISOString()})`)
try {
  // guest
  const ctxG = await browser.newContext()
  let o = await open(ctxG, 0, false)
  await sleep(1500)
  let gv = await guestVisible(o.page)
  check('A', 'guest: old buttons visible, zero requests to landing endpoint', o.reqs.length === 0 && gv.includes('خرید سهام') && gv.includes('عضویت در سامانه اعتبار'), `requests=${o.reqs.length} guestVisible="${gv.replace(/\s+/g, ' ').slice(0, 160)}"`)
  await o.page.close()

  // member with shares, period open
  const ctxB = await browser.newContext()
  const okB = await uiLogin(ctxB, SHARES.phone, SHARES.pw)
  o = await open(ctxB, 2500)
  const ready = await slotHeights(o.page)
  const st = await sessionText(o.page)
  const diffs = ready.map((h, i) => Math.abs(h - (o.pendingH?.[i] ?? 0))).filter((_, i) => ready[i] > 0 || o.pendingH?.[i] > 0)
  const maxDiff = Math.max(0, ...diffs)
  check('B1', 'member+shares, open: greeting + balance + «خرید سهام» + «ورود به پیشخوان»', okB && st.includes('گرامی') && st.includes('سهام شما') && st.includes('خرید سهام') && st.includes('ورود به پیشخوان'), `text="${st.replace(/\s+/g, ' ').slice(0, 220)}"`)
  check('B2', 'exactly 1 request to landing endpoint', o.reqs.length === 1, `requests=${o.reqs.length}`)
  check('B3', 'session-slot height diff pending vs ready <= 2px', maxDiff <= 2, `pending=${JSON.stringify(o.pendingH)} ready=${JSON.stringify(ready)} maxDiff=${maxDiff}`)
  await o.page.close()

  // zero shares, open
  const ctxP = await browser.newContext()
  const okP = await uiLogin(ctxP, ZERO.phone, ZERO.pw)
  o = await open(ctxP)
  const sp = await sessionText(o.page)
  check('P', 'member 0 shares, open: «خرید سهام» + invite sentence, no «۰ سهم»', okP && sp.includes('خرید سهام') && sp.includes('جایگاه شما در تعاونی آماده است') && !sp.includes('۰ سهم'), `text="${sp.replace(/\s+/g, ' ').slice(0, 220)}"`)
  await o.page.close()

  // closed period
  put('enrollment.closePurchase', 'true')
  put('enrollment.deadlineDate', '2020-01-01')
  o = await open(ctxB)
  const sc = await sessionText(o.page)
  const bodyAll = await o.page.innerText('body')
  const negHit = sc.match(NEG)
  check('T', 'member, period closed: panel + «گزارش تعاونی», no «خرید سهام», no negative text in session slots', sc.includes('ورود به پیشخوان') && sc.includes('گزارش تعاونی') && !sc.includes('خرید سهام') && !negHit, `text="${sc.replace(/\s+/g, ' ').slice(0, 200)}" negHit=${negHit?.[0] ?? 'none'} (whole-page neg match, informational: ${bodyAll.match(NEG)?.[0] ?? 'none'})`)
  await o.page.close()
  for (const k of KEYS) put(k, orig[k])

  // admin without Personnel
  const ctxS = await browser.newContext()
  const okS = await uiLogin(ctxS, ADMINNOP.phone, ADMINNOP.pw)
  o = await open(ctxS)
  const ss = await sessionText(o.page)
  check('S', 'admin without Personnel: name + panel only, no buy button, no balance line', okS && ss.includes('گرامی') && ss.includes('ورود به پیشخوان') && !ss.includes('خرید سهام') && !ss.includes('سهام شما') && !ss.includes('سهم'), `text="${ss.replace(/\s+/g, ' ').slice(0, 200)}"`)
  await o.page.close()

  // stale cookie
  const ctxJ = await browser.newContext()
  await ctxJ.addCookies([{ name: 'atlas_signed_in', value: '1', domain: 'localhost', path: '/' }])
  o = await open(ctxJ, 0, false)
  await sleep(2500)
  const gj = await guestVisible(o.page)
  const ck = (await ctxJ.cookies()).find((c) => c.name === 'atlas_signed_in')
  check('J', 'stale cookie: guest buttons shown and cookie cleared', gj.includes('خرید سهام') && !ck, `requests=${o.reqs.length} cookiePresent=${!!ck} guestVisible="${gj.replace(/\s+/g, ' ').slice(0, 100)}"`)
  await o.page.close()

  // witnesses without a production build (dev server)
  const html = await (await fetch(BASE + '/')).text()
  const nSlots = (html.match(/data-atlas-session-slot/g) ?? []).length
  check('W3', 'slot markers in guest HTML (dev; expected 6)', nSlots === 6, `count=${nSlots}`)
  check('W4', 'indicator cookie name present, no personal name in guest HTML (dev)', html.includes('atlas_signed_in') && !html.includes('آزمون'), `atlas_signed_in=${html.includes('atlas_signed_in')}`)
  const h1 = await fetch(BASE + '/'), h2 = await fetch(BASE + '/')
  console.log(`ℹ️ W2 observation (dev, not prod): x-nextjs-cache=${h1.headers.get('x-nextjs-cache')}/${h2.headers.get('x-nextjs-cache')} age=${h1.headers.get('age')}/${h2.headers.get('age')} cache-control=${h2.headers.get('cache-control')}`)
} finally {
  for (const k of KEYS) put(k, orig[k])
  console.log(`restored: ${JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, get(k)])))} (window end ${new Date().toISOString()})`)
  await browser.close()
}
const fails = results.filter((x) => !x.ok).length
console.log(`SUMMARY pass=${results.length - fails} fail=${fails}`)
process.exit(fails ? 1 : 0)
