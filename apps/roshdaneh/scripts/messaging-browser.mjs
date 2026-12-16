// Run only against a disposable loopback app with external integrations disabled.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient as Social } from '@prisma/roshdaneh-client'
import { PrismaClient as Foundation } from '@prisma/bonyad-roshd-client'

const env = process.env
const baseURL = env.MESSAGING_E2E_URL
assert.match(baseURL, /^http:\/\/127\.0\.0\.1:\d+$/)
const { chromium } = createRequire(import.meta.url)(env.PLAYWRIGHT_MODULE || 'playwright')
function testAdapter(url) {
  const parsed = new URL(url)
  assert.equal(parsed.hostname, '127.0.0.1')
  assert.match(parsed.pathname, /_test$/)
  return new PrismaPg({ connectionString: url })
}
const db = new Social({ adapter: testAdapter(env.ROSHDANEH_TEST_DATABASE_URL) })
const foundation = new Foundation({ adapter: testAdapter(env.BONYAD_ROSHD_TEST_DATABASE_URL) })
const org = randomUUID(), club = randomUUID(), password = randomUUID()
const users = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
const [manager, reader, admin, stranger] = users
let browser
const errors = []
const receipts = []
const frames = []
async function login(id, width) {
  const context = await browser.newContext({ baseURL, viewport: { width, height: 850 } })
  const { csrfToken } = await (await context.request.get('/api/auth/csrf')).json()
  await context.request.post('/api/auth/callback/password', { form: { csrfToken, identifier: id + '@example.invalid', password, json: 'true', callbackUrl: baseURL + '/dashboard' } })
  assert.equal((await (await context.request.get('/api/auth/session')).json()).user?.id, id)
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => errors.push(e.name))
  page.on('websocket', socket => socket.on('framereceived', frame => frames.push(String(frame.payload))))
  return page
}
async function api(page, path, data, expected = 200) {
  const response = await page.request.fetch('/api/' + path, { method: data ? 'POST' : 'GET', data })
  assert.equal(response.status(), expected, path + ' returned ' + response.status())
  return response.json()
}
async function open(page, id) {
  await page.goto('/dashboard/messages/chat/' + id)
  await page.getByText(/^متصل/).first().waitFor()
  await page.locator('main h1').first().waitFor()
}
async function exchange(a,b,text) {
  const count = frames.length
  await a.getByLabel('متن پیام').fill(text)
  const start = performance.now()
  await a.getByRole('button',{ name: 'ارسال پیام', exact: true }).click()
  await b.getByText(text, { exact: true }).waitFor({ timeout: 7000 })
  receipts.push(Math.round(performance.now() - start))
  assert.ok(frames.slice(count).some(f => f.includes('changed')))
  assert.ok(!frames.some(f => f.includes(text)))
  assert.equal(await b.getByText(text, { exact: true }).count(), 1)
}
async function run() {
  const hash = await bcrypt.hash(password, 4)
  await foundation.organization.create({ data: { id: org, name: 'مجموعه آزمایشی', slug: org } })
  await foundation.growthClub.create({ data: { id: club, name: 'گروه کاوش', slug: club, organizationId: org, summary: 'Synthetic' } })
  for (const [index,id] of users.entries()) {
    const name = ['مدیر باشگاه','عضو آزمایشی','مدیر مجموعه','کاربر دیگر'][index]
    await db.user.create({ data: { id, email: id + '@example.invalid', username: id, displayName: name, password: hash, organizationId: org } })
    await foundation.user.create({ data: { id, name, password: hash, organizationId: org,
      memberships: { create: { organizationId: org, role: id === admin ? 'ADMIN' : 'OPERATOR' } },
      registrationApplication: { create: { organizationId: org, status: 'APPROVED', reviewedById: 'synthetic-reviewer', reviewedAt: new Date(),
        membershipKind: 'PERSONAL', membershipReason: 'Synthetic', consentAt: new Date(), identityDocumentMime: 'image/png', identityDocument: new Uint8Array([1,2]) } } } })
  }
  await foundation.growthClubMember.createMany({ data: [{ clubId: club, userId: manager, role: 'MANAGER' }, { clubId: club, userId: reader }] })
  browser = await chromium.launch({ executablePath: env.CHROMIUM_PATH || undefined, headless: true, args: ['--disable-dev-shm-usage'] })
  const a = await login(manager, 1280), b = await login(reader, 390), owner = await login(admin, 1100), outsider = await login(stranger, 390)
  console.log('Authenticated four isolated accounts')
  await a.goto('/dashboard/user/' + reader)
  await a.getByRole('button', { name: 'پیام', exact: true }).click()
  await a.waitForURL('**/dashboard/messages/chat/*')
  const dm = new URL(a.url()).pathname.split('/').pop()
  await a.getByText(/^متصل/).first().waitFor()
  await open(b, dm)
  await exchange(a, b, 'پیام مستقیم آزمایشی')
  await exchange(b, a, 'پاسخ از نمایشگر کوچک')
  await api(outsider, 'conversations/' + dm + '/messages', null, 404)
  console.log('Profile, bidirectional DM, private frames and outsider denial passed')
  await b.context().setOffline(true)
  await b.getByText(/^آفلاین/).first().waitFor()
  const key = randomUUID()
  const sendPath = 'conversations/' + dm + '/messages'
  const payload = { content: 'ارسال هنگام وقفه', clientId: key }
  await api(a, sendPath, payload, 201)
  await api(a, sendPath, payload)
  await b.context().setOffline(false)
  await b.getByText(payload.content, { exact: true }).waitFor()
  await b.reload()
  await b.getByText(payload.content, { exact: true }).waitFor()
  assert.equal(await db.message.count({ where: { conversationId: dm, clientId: key } }), 1)
  console.log('Network recovery, persistence and retries passed')
  // Only the receiving page loses its live configuration. REST must keep working.
  const endpoint = '**/api/realtime/token'
  await b.route(endpoint, route => route.fulfill({ status: 503, json: {} }))
  await b.reload()
  await b.getByText(/^به‌روزرسانی دوره‌ای/).first().waitFor()
  await b.getByText(payload.content, { exact: true }).waitFor()
  const fallbackText = 'تحویل دوره‌ای بدون اتصال زنده'
  await api(a, sendPath, { content: fallbackText, clientId: randomUUID() }, 201)
  await b.getByText(fallbackText, { exact: true }).waitFor({ timeout: 30000 })
  await b.unroute(endpoint)
  await open(b, dm)
  assert.equal(await b.getByText(fallbackText, { exact: true }).count(), 1)
  await db.user.update({ where: { id: reader }, data: { deniedTabs: ['messages'] } })
  await api(b, 'realtime/token', {}, 403)
  await api(b, sendPath, null, 403)
  const before = await db.notification.count({ where: { userId: reader } })
  await api(a, sendPath, { content: 'محدودیت موقت', clientId: randomUUID() }, 201)
  assert.equal(await db.notification.count({ where: { userId: reader } }), before)
  await db.user.update({ where: { id: reader }, data: { deniedTabs: [] } })
  await api(b, 'realtime/token', {})
  await open(b, dm)
  console.log('REST fallback, live recovery, token denial and notification suppression passed')
  await a.goto('/dashboard/messages')
  await a.getByText('مدیریت گروه‌ها و کانال‌ها').click()
  await a.getByLabel('باشگاه مبدأ').selectOption(club)
  await a.getByLabel('انتخاب عضو').selectOption(reader)
  await a.getByRole('button',{ name: 'افزودن عضو' }).click()
  await a.getByText('عضویت ثبت شد.').waitFor()
  const group = (await db.conversation.findUniqueOrThrow({ where: { growthClubId: club } })).id
  await api(outsider,'conversations/' + group + '/realtime-token',{},404)
  await api(outsider,'conversations/' + group + '/messages',null,404)
  await open(a,group)
  await open(b,group)
  await exchange(a,b,'پیام باشگاه')
  for (const width of [320,390,768,1280]) {
    await b.setViewportSize({ width, height: 850 })
    assert.equal(await b.evaluate(() => document.documentElement.scrollWidth - innerWidth),0)
  }
  console.log('Manager enrollment, club delivery, outsider rejection and widths passed')
  const channel = (await api(owner,'conversations',{ kind: 'CHANNEL', title: 'خبرهای سازمان', official: true },201)).id
  await api(a,'conversations/' + channel + '/members',{ clubId: club, userId: reader })
  await open(owner,channel)
  await open(b,channel)
  await b.getByText('تنها مدیران کانال می‌توانند پیام بفرستند.').waitFor()
  assert.equal(await b.getByLabel('متن پیام').count(),0)
  await api(b,'conversations/' + channel + '/messages',{ content: 'رد شود', clientId: randomUUID() },403)
  await exchange(owner,b,'اعلان مدیر')
  const notices = await api(b,'notifications')
  assert.ok(notices.notifications.some(n => n.url?.endsWith(channel) && n.type === 'message'))
  console.log('Read-only channel and scoped notification passed')
  for (const page of [b,a]) {
    const ready = page.waitForResponse(r => r.url() === baseURL + '/api/explore' && r.status() === 200)
    await page.goto('/dashboard/explore/community')
    await ready
    await page.locator('textarea[aria-label="متن نوشته"]:visible').waitFor()
    await page.waitForFunction(() => document.querySelectorAll('#post-club option').length >= 2)
  }
  await a.locator('#post-club').selectOption(club)
  await a.getByLabel('متن نوشته').fill('گزارش تازه باشگاه')
  await a.locator('form').filter({ has: a.getByLabel('متن نوشته') }).getByRole('button').click()
  await b.getByText('گزارش تازه باشگاه',{exact:true}).waitFor({timeout:7000})
  await b.getByRole('button',{ name: /پسند/ }).first().click()
  await a.getByRole('button',{ name: /پسند.*1/ }).first().waitFor({timeout:7000})
  await b.getByPlaceholder('دیدگاه بنویسید…').fill('دیدگاه آزمایشی')
  await b.getByRole('button',{ name:'ارسال',exact:true }).click()
  await a.getByText('دیدگاه آزمایشی',{exact:true}).waitFor({timeout:7000})
  await api(outsider,'explore?club=' + club,null,403)
  console.log('Explore post, reaction, comment, club filter passed')
  await foundation.growthClubMember.update({ where: { clubId_userId: { clubId: club, userId: reader } }, data: { status: 'INACTIVE' } })
  await api(b,'conversations/' + group + '/messages',null,404)
  await api(b,'conversations/' + channel + '/messages',null,404)
  assert.equal((await api(b,'notifications')).notifications.some(n => n.url?.endsWith(channel)),false)
  assert.deepEqual(errors,[])
  console.log('Revocation passed. Local click-to-render milliseconds', receipts)
}
try { await run() } finally {
  await browser?.close()
  await db.conversation.deleteMany({ where: { organizationId: org } })
  await db.user.deleteMany({ where: { id: { in: users } } })
  await foundation.organization.deleteMany({ where: { id: org } })
  await foundation.user.deleteMany({ where: { id: { in: users } } })
  await Promise.all([db.$disconnect(),foundation.$disconnect()])
}
