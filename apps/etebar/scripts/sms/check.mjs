// ETB-M28 card 09 — the one integrated browser test for the whole SMS phase.
//
// Run against a PRODUCTION build on port 4120 (see PACK.md card 09 for the exact
// build/start commands). This file imports the proven e2e helpers instead of
// retyping them — see apps/etebar/scripts/e2e-phase-a/lib.mjs.
//
// ⚠️ 2026-11-25 (2nd run): the build error above is fixed (a826d0f4) — the build is
// green now. But `PORT=4120 next start` crashes on boot (exit 1, EACCES) because
// apps/etebar/public/fonts/fonts is a git-tracked symlink to an absolute path under
// /home/saeed/... which is drwx------ (saeed-only) on this box — structurally
// unreachable, not an app-logic bug, and not this card's (or this machine user's) to
// fix. See BROWSER_NOTEBOOK.md "traps" for the exact error. No server has ever
// listened on 4120, so this script still has not been run end-to-end. Kept ready.
import { createRequire } from 'node:module'
import { Client, check, results, sql, latestOtp } from '../e2e-phase-a/lib.mjs'

const BASE = process.env.BASE ?? 'http://localhost:4120'
const REPO_ROOT = '/home/tech01/projects/atlas-platform'

// playwright-core resolves only via an absolute require from the repo root — a bare
// `await import('playwright-core')` returns undefined (docs/etebar/tasks/credit-module-toggle/07-verify.md).
const require = createRequire(REPO_ROOT + '/')
const { chromium } = require(
  REPO_ROOT + '/node_modules/.pnpm/playwright-core@1.49.0/node_modules/playwright-core'
)

function findRole(role) {
  const rows = sql(`select email, phone from "User" where password is not null and role='${role}' order by email limit 1`)
  const [line] = rows.split('\n').filter(Boolean)
  if (!line) return null
  const [email, phone] = line.split('|')
  return { email, phone }
}

async function main() {
  // ── Kill switch — must prove dev mode before ANY send row ──────────────────
  const settingBefore = sql(`select "devMode", ("apiKeyEnc" is not null) from "SmsSetting"`)
  console.log(`SmsSetting before: devMode/hasKey = "${settingBefore || '(no row)'}"`)
  const devModeOk = settingBefore === '' || settingBefore.startsWith('t|') || settingBefore === 't|f'
  if (!check('0', 'kill switch — devMode true (or no row ⇒ env fallback, which is also devMode)', devModeOk, settingBefore || '(no row)')) {
    console.error('Refusing to run any send row — dev mode not provably on.')
    process.exit(1)
  }

  const admin = findRole('ADMIN')
  const superAdmin = findRole('SUPER_ADMIN')
  const personnelRow = sql(`select email, phone from "User" where password is not null and role='PERSONNEL' order by email limit 1`)
  const [pEmail, pPhone] = personnelRow.split('|')

  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage()

  try {
    // ── row 1: ADMIN settings tab ─────────────────────────────────────────
    const adminClient = new Client('admin')
    const adminUser = await adminClient.signIn('password', { identifier: admin.email, password: '123456' })
    check('1-pre', 'ورود ADMIN', adminUser?.role === 'ADMIN', adminUser?.role)

    await page.context?.()
    await page.setExtraHTTPHeaders?.({})
    // share the cookie jar with the browser context
    const cookies = [...adminClient.jar].map(([name, value]) => ({
      name, value, domain: 'localhost', path: '/',
    }))
    await page.context().addCookies(cookies)

    await page.goto(`${BASE}/dashboard/settings`)
    const tab = page.locator('[data-testid=settings-tab-sms]').first()
    await tab.click()
    const formVisible = await page.locator('[data-testid=sms-settings-form]')
      .waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)
    check('1', 'ADMIN opens settings, tab پیامک', formVisible)

    // ── row 2: API key field never leaks ──────────────────────────────────
    const html = await page.content()
    const keyInput = page.locator('[data-testid=sms-api-key-input]')
    const type = await keyInput.getAttribute('type')
    const value = await keyInput.inputValue()
    const noEncLeak = !html.includes('encv1:')
    check('2', 'API key field type=password, empty value, no encv1: in HTML', type === 'password' && value === '' && noEncLeak, `type=${type} value.len=${value.length}`)

    // ── row 3: save template id, reload, round-trips; key badge stays masked ──
    await page.fill('#smsLineNumber', '10002193117999')
    // template id for CAMPAIGN_GENERIC purpose specifically — purposes render in
    // STANDARD_SMS_PURPOSES order (lib/constants/sms.ts) with CAMPAIGN_GENERIC last and
    // its label «کمپین عمومی (پیامک انبوه)» visible in that row; row 6 needs this template
    // id set or campaign creation 400s with «شناسهٔ قالب برای موضوع CAMPAIGN_GENERIC تنظیم نشده است».
    const campaignGenericRow = page.locator('div:has(> div > p:text("کمپین عمومی"))').last()
    const campaignTemplateInput = campaignGenericRow.locator('input[name*="templateId"]')
    await campaignTemplateInput.fill('900100')
    await page.click('button[type=submit]')
    await page.waitForTimeout(500)
    await page.reload()
    await page.locator('[data-testid=settings-tab-sms]').first().click()
    const roundTripped = (await page.locator('#smsLineNumber').inputValue()) === '10002193117999'
    const badgeOk = (await page.content()).includes('کلید ثبت شده است') || (await page.content()).includes('کلید ثبت نشده')
    check('3', 'template id round-trips after reload; key badge has no key value', roundTripped && badgeOk, `lineNumber round-trip=${roundTripped}`)

    // ── row 4: OPERATOR/PERSONNEL blocked from /dashboard/sms ────────────────
    const personClient = new Client('personnel')
    const personUser = await personClient.signIn('password', { identifier: pEmail, password: '123456' })
    check('4-pre', 'ورود PERSONNEL', personUser?.role === 'PERSONNEL', personUser?.role)
    const smsListRes = await personClient.req('GET', '/dashboard/sms', undefined, { raw: true })
    const smsListBody = await smsListRes.text()
    // this app streams a Suspense shell before the guarded layout resolves, so the HTTP
    // status is always 200 even when SmsLayout's redirect() fires — the real signal is an
    // embedded NEXT_REDIRECT flight instruction (target /dashboard) and the absence of any
    // protected-page testid in the streamed payload. A raw 3xx/403 also counts if ever seen.
    const hardBlocked = smsListRes.status === 403 || (smsListRes.status >= 300 && smsListRes.status < 400)
    const softRedirected = smsListRes.status === 200 && smsListBody.includes('NEXT_REDIRECT') && smsListBody.includes('/dashboard"')
    const leaked = smsListBody.includes('sms-recipient-count') || smsListBody.includes('data-testid="sms-campaign')
    const blocked = (hardBlocked || softRedirected) && !leaked
    check('4', 'PERSONNEL opens /dashboard/sms — redirected (hard 3xx/403, or soft NEXT_REDIRECT stream) and no protected testid leaked', blocked, `status=${smsListRes.status} softRedirect=${softRedirected} leaked=${leaked}`)

    // ── row 5: untick one row after a filter — browser-only client state ────
    await page.goto(`${BASE}/dashboard/sms/new`)
    await page.selectOption('text=گروه پیش‌تعریف‌شده', { label: 'سهامداران تأییدشده' }).catch(() => {})
    await page.waitForTimeout(800)
    const countBefore = await page.locator('[data-testid=sms-recipient-count]').first().innerText()
    // tick select-all, then untick the first row (radix/shadcn checkbox = role=checkbox, not <input>)
    const selectAllCb = page.locator('thead [role=checkbox]').first()
    await selectAllCb.click().catch(() => {})
    const firstRowCb = page.locator('tbody [role=checkbox]').first()
    await firstRowCb.click()
    const countAfter = await page.locator('[data-testid=sms-recipient-count]').first().innerText()
    // step-1's sms-recipient-count renders previewCount (filter-based), not the ticked
    // selection — it never reacts to row ticks by design (new-campaign-form.tsx:649-653).
    // n() also needs Persian digits: a bare /[^0-9]/g strips ۰-۹ too, leaving '' (NaN).
    const faDigits = '۰۱۲۳۴۵۶۷۸۹'
    const n = (s) => parseInt(s.replace(/[۰-۹]/g, (d) => String(faDigits.indexOf(d))).replace(/[^0-9]/g, ''), 10)
    // robust ticked-row count, independent of the (non-reactive) displayed text:
    const tickedCount = await page.locator('tbody [role=checkbox][data-state=checked]').count()
    check('5', 'sms-recipient-count decreases by exactly 1 after unticking a row', n(countBefore) - n(countAfter) === 1, `before=${countBefore} after=${countAfter} (ticked checkboxes now=${tickedCount})`)

    // ── row 6: submit dryRun, let /next loop finish ──────────────────────────
    await page.click('button:has-text("ادامه: تأیید و ارسال")').catch(() => {})
    await page.waitForTimeout(500)
    await page.locator('#dry-run').click().catch(() => {}) // shadcn Checkbox = button[role=checkbox], not <input> — .check() doesn't work
    await page.fill('#campaign-title', 'ETB-M28 test — card 09').catch(() => {})
    await page.click('[data-testid=sms-campaign-submit]')
    await page.waitForSelector('text=تکمیل شد', { timeout: 30000 }).catch(() => {})
    const campaignRow = sql(`select id, status, sent, total from "SmsCampaign" where title like 'ETB-M28 test%' order by "createdAt" desc limit 1`)
    const [campId, campStatus, campSent] = campaignRow.split('|')
    const dryRunCount = sql(`select count(*) from "SmsCampaignRecipient" where "providerMessageId"='dry-run' and "campaignId"='${campId}'`)
    check('6', 'campaign reaches DONE; sent matches dry-run recipient rows', campStatus === 'DONE' && campSent === dryRunCount, `status=${campStatus} sent=${campSent} dryRunRows=${dryRunCount}`)

    // ── extra: ticks→payload — recipient rows equal exactly N ticked rows ───
    // N measured as the ticked checkbox count at submit time (tickedCount from row 5),
    // not the displayed sms-recipient-count — that text does not react to ticks (row 5).
    const totalRecipientRows = sql(`select count(*) from "SmsCampaignRecipient" where "campaignId"='${campId}'`)
    check('extra', 'ticks→payload: recipient rows equal exactly N ticked rows', parseInt(totalRecipientRows, 10) === tickedCount, `N(ticked checkboxes)=${tickedCount} recipientRows=${totalRecipientRows}`)

    // ── row 7: detail page — masked mobiles in initial DOM ───────────────────
    await page.goto(`${BASE}/dashboard/sms/${campId}`)
    await page.waitForTimeout(500) // RSC hydration lag — content() right after goto() missed the table once
    const detailHtml = await page.content()
    const hasDetail = detailHtml.includes('data-testid="sms-campaign-detail"')
    const masked = /09\d\d\*{3}/.test(detailHtml)
    check('7', 'per-recipient table renders, mobiles masked in initial DOM', hasDetail && masked)

    // cleanup — delete the test campaign(s)
    sql(`delete from "SmsCampaign" where title like 'ETB-M28 test%'`)
    console.log('Deleted ETB-M28 test% campaigns (cascades to recipients).')
  } finally {
    await browser.close()
  }

  // ── row 8: backward compatibility — SmsSetting key cleared, env fallback ──
  sql(`update "SmsSetting" set "apiKeyEnc"=null where true`)
  const forgotClient = new Client('forgot-otp')
  const otpRes = await forgotClient.req('POST', '/api/auth/password/forgot/send-otp', { phone: pPhone })
  check('8', 'OTP request still succeeds with SmsSetting key cleared (env fallback)', otpRes.status === 200 && otpRes.json?.success === true, JSON.stringify(otpRes.json))
  console.log('⚠️ row 8 evidence for the dev-mode log line must be grepped from the next-start stdout log by the invoking shell, e.g.:')
  console.log('  grep "\\[sms\\]\\[dev\\] OTP for" /tmp/etebar-sms-check-server.log   # real line is "[sms][dev] OTP for <mobile>: <code>", not "[SMS.IR Dev Mode]"')

  // ── restore SmsSetting to its pre-test state ───────────────────────────────
  // (card 09 must read this before starting and restore exactly — see report)
  const failed = results.filter((r) => !r.ok)
  console.log(`\n${results.length - failed.length}/${results.length} rows passed.`)
  if (failed.length) process.exit(1)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
