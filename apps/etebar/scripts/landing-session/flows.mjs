// ETB-M8 — registration-v2 + my-shares-v2 short flows (dev, mock KYC). Stops before any payment.
// Usage: BASE=http://localhost:4100 node apps/etebar/scripts/landing-session/flows.mjs
import { check, results, sql, nationalCode } from '../e2e-phase-a/lib.mjs'
import { BASE, launch, uiLogin, sleep } from './_pw.mjs'

const SHARES = { phone: '09990000001', pw: 'Test-123456' }
const ZERO = { phone: '09990000006', pw: 'Test-123456' }
const GATE = { phone: '09990000004', pw: 'Test-123456' }
const UNKNOWN = '09123450001'
const WARNING = 'در صورت صحیح نبودن اطلاعات شما، فرایند سهامدار شدن شما تا دور بعدی افزایش سرمایه تعاونی تأخیر خواهد افتاد.'
const squash = (s) => s.replace(/\s+/g, ' ').trim()
const browser = await launch()

async function loginAttempt(phone, pw) {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto(BASE + '/login')
  await page.fill('#phone', phone)
  await page.locator('button[type=submit]').first().click()
  await sleep(2500)
  const hasPw = (await page.locator('#password').count()) > 0
  let text = ''
  if (hasPw) {
    await page.fill('#password', pw)
    await page.locator('button[type=submit]').first().click()
    await sleep(3500)
  }
  text = squash(await page.innerText('body'))
  const alerts = await page.locator('[role=alert]').allInnerTexts()
  await ctx.close()
  return { hasPw, text, alerts: alerts.map(squash), url: page.url() }
}

const gOrig = sql(`select "registrationApprovalStatus" || '/' || coalesce("registrationReviewNote", '~NULL~') from "Personnel" where mobile='${GATE.phone}'`)
console.log(`orig gate-fixture Personnel(registrationApprovalStatus/note)=${gOrig} (window start ${new Date().toISOString()})`)
try {
  // R1 password-first: password step, no SMS
  const otpBefore = sql(`select count(*) from "OTP" where mobile='${SHARES.phone}'`)
  let r = await loginAttempt(SHARES.phone, SHARES.pw)
  const otpAfter = sql(`select count(*) from "OTP" where mobile='${SHARES.phone}'`)
  check('R1', 'login: user with password goes straight to password step, no OTP/SMS row created, lands on dashboard', r.hasPw && otpBefore === otpAfter && r.url.includes('/dashboard'), `passwordStep=${r.hasPw} otp rows ${otpBefore}->${otpAfter} url=${r.url}`)

  // R2 unknown mobile -> not a password step
  r = await loginAttempt(UNKNOWN, 'x')
  check('R2', 'login: unknown mobile does not show password step (offers registration path)', !r.hasPw, `passwordStep=${r.hasPw} text="${r.text.slice(0, 260)}"`)

  // R3 three-field registration UI
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto(BASE + '/register/personnel/step-1?mobile=' + UNKNOWN)
  await sleep(2500)
  const inputs = await page.evaluate(() => [...document.querySelectorAll('input,select,textarea')].filter((e) => e.type !== 'hidden').map((e) => (e.id || e.name || e.getAttribute('data-testid') || e.type) + (e.disabled ? '(disabled)' : '')))
  const tids = await page.evaluate(() => [...document.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid')))
  const extra = inputs.filter((n) => /first|last|father|employ|personnelCode|type/i.test(n) && !n.includes('disabled'))
  check('R3', 'registration step 1: national code + birth date + (disabled) mobile + consent; no name / employment-type / personnel-code fields', tids.includes('signup-national-code') && tids.includes('signup-birth-date') && tids.includes('signup-consent') && extra.length === 0, `inputs=${JSON.stringify(inputs)} testids=${JSON.stringify(tids)}`)
  await ctx.close()

  // R4 off-roster gate (allowOffRoster=${}false) -> NOT_IN_ROSTER message
  const allow = sql(`select value from "SystemSetting" where key='registration.allowOffRoster'`)
  const res = await fetch(BASE + '/api/auth/personnel/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nationalCode: nationalCode('777777771'), mobile: UNKNOWN, birthDate: '1370/01/01' }) })
  const j = await res.text()
  check('R4', 'off-roster national code with allowOffRoster=false: 404 NOT_IN_ROSTER + roster message', allow === 'false' && res.status === 404 && j.includes('NOT_IN_ROSTER') && j.includes('فهرست پرسنل'), `allowOffRoster=${allow} HTTP ${res.status} ${j.slice(0, 220)}`)

  // R5/R6 pending / rejected gate at login
  sql(`update "Personnel" set "registrationApprovalStatus"='PENDING' where mobile='${GATE.phone}'`)
  r = await loginAttempt(GATE.phone, GATE.pw)
  check('R5', 'PENDING account: login blocked with «در انتظار تأیید مدیر» message', !r.url.includes('/dashboard') && /در انتظار/.test(r.alerts.join(' ') + r.text), `url=${r.url} alerts=${JSON.stringify(r.alerts)}`)
  sql(`update "Personnel" set "registrationApprovalStatus"='REJECTED', "registrationReviewNote"='یادداشت آزمون' where mobile='${GATE.phone}'`)
  r = await loginAttempt(GATE.phone, GATE.pw)
  check('R6', 'REJECTED account: login blocked with rejection message incl. admin note', !r.url.includes('/dashboard') && /رد شده|تایید نشد|تأیید نشد/.test(r.alerts.join(' ') + r.text) && r.text.includes('یادداشت آزمون'), `url=${r.url} alerts=${JSON.stringify(r.alerts)}`)

  // M1 my-shares smart button + confirmation step (stops before the gateway)
  const ctxM = await browser.newContext()
  const okM = await uiLogin(ctxM, SHARES.phone, SHARES.pw)
  const pm = await ctxM.newPage()
  let gateway = 0
  pm.on('request', (q) => { if (/zibal|payment/i.test(q.url()) && !q.url().startsWith(BASE)) gateway++ })
  await pm.goto(BASE + '/dashboard/my-shares')
  await pm.waitForSelector('[data-testid=buy-shares-button],[data-testid=complete-profile-button]', { timeout: 30000 }).catch(() => {})
  const buy = pm.locator('[data-testid=buy-shares-button]')
  const buyTxt = (await buy.count()) ? squash(await buy.first().innerText()) : null
  check('M1', 'fully complete profile: smart button reads «خرید سهم»/«خرید سهام»', okM && !!buyTxt && /خرید سهم/.test(buyTxt), `button="${buyTxt}"`)
  if (buyTxt) {
    await buy.first().click()
    await pm.waitForSelector('[data-testid=profile-confirm-warning]', { timeout: 15000 }).catch(() => {})
    const warn = squash(await pm.locator('[data-testid=profile-confirm-warning]').innerText().catch(() => ''))
    const summary = squash(await pm.locator('[data-testid=profile-confirm-summary]').innerText().catch(() => ''))
    const before = await pm.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim() + ':' + (b.disabled ? 'disabled' : 'enabled')).join(' | '))
    await pm.locator('[data-testid=profile-confirm-checkbox]').click()
    await sleep(500)
    const after = await pm.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim() + ':' + (b.disabled ? 'disabled' : 'enabled')).join(' | '))
    check('M2', 'confirmation step: summary + fixed warning text + checkbox', summary.length > 20 && warn.includes(WARNING), `warning="${warn}" summary="${summary.slice(0, 160)}"`)
    check('M3', 'checkbox gates the payment button (disabled before, enabled after); stopped before gateway, no gateway request', before !== after && gateway === 0, `before=[${before}] after=[${after}] gatewayRequests=${gateway}`)
  }
  await ctxM.close()

  // M4 incomplete profile -> «تکمیل اطلاعات»
  const ctxZ = await browser.newContext()
  const okZ = await uiLogin(ctxZ, ZERO.phone, ZERO.pw)
  const pz = await ctxZ.newPage()
  await pz.goto(BASE + '/dashboard/my-shares')
  await pz.waitForSelector('[data-testid=buy-shares-button],[data-testid=complete-profile-button]', { timeout: 30000 }).catch(() => {})
  const cp = pz.locator('[data-testid=complete-profile-button]')
  const cpTxt = (await cp.count()) ? squash(await cp.first().innerText()) : null
  const href = (await cp.count()) ? await cp.first().getAttribute('href') : null
  check('M4', 'incomplete profile: smart button reads «تکمیل اطلاعات» linking to complete-profile', okZ && cpTxt === 'تکمیل اطلاعات' && href?.includes('complete-profile'), `button="${cpTxt}" href=${href}`)
  await ctxZ.close()
} finally {
  const [st, note] = gOrig.split('/')
  sql(`update "Personnel" set "registrationApprovalStatus"='${st}', "registrationReviewNote"=${note === '~NULL~' ? 'null' : `'${note}'`} where mobile='${GATE.phone}'`)
  console.log(`restored gate fixture: ${sql(`select "registrationApprovalStatus" || '/' || coalesce("registrationReviewNote", '~NULL~') from "Personnel" where mobile='${GATE.phone}'`)}; profileConfirmedAt untouched: ${sql(`select count(*) from "Personnel" where mobile='${SHARES.phone}' and "profileConfirmedAt" is not null`)} confirmed rows (window end ${new Date().toISOString()})`)
  await browser.close()
}
const fails = results.filter((x) => !x.ok).length
console.log(`SUMMARY pass=${results.length - fails} fail=${fails}`)
process.exit(fails ? 1 : 0)
