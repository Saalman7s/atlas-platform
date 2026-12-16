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
assert.equal(env.ROSHDANEH_DATABASE_URL, env.ROSHDANEH_TEST_DATABASE_URL, 'Social test URL mismatch')
assert.equal(env.BONYAD_ROSHD_DATABASE_URL, env.BONYAD_ROSHD_TEST_DATABASE_URL, 'Foundation test URL mismatch')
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
const [manager, reader, admin] = users
let browser
const errors = []

async function login(id, width) {
  const context = await browser.newContext({ baseURL, viewport: { width, height: 850 } })
  const { csrfToken } = await (await context.request.get('/api/auth/csrf')).json()
  await context.request.post('/api/auth/callback/password', { form: { csrfToken, identifier: id + '@example.invalid', password, json: 'true', callbackUrl: baseURL + '/dashboard' } })
  assert.equal((await (await context.request.get('/api/auth/session')).json()).user?.id, id)
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => errors.push([page.url(),e.name,e.message,e.stack?.slice(0,320)]))

  return page
}
async function run() {
  const hash = await bcrypt.hash(password, 4)
  await foundation.organization.create({ data: { id: org, name: 'مجموعه آزمایشی', slug: org } })
  await foundation.growthClub.create({ data: { id: club, name: 'گروه کاوش', slug: club, organizationId: org, summary: 'Synthetic' } })
  for (const [index,id] of users.entries()) {
    const name = ['مدیر باشگاه','عضو آزمایشی '+reader.slice(0,8),'مدیر مجموعه','کاربر دیگر'][index]
    await db.user.create({ data: { id, email: id + '@example.invalid', username: id, displayName: name, password: hash, organizationId: org } })
    await foundation.user.create({ data: { id, name, password: hash, organizationId: org,
      memberships: { create: { organizationId: org, role: id === admin ? 'ADMIN' : 'OPERATOR' } },
      registrationApplication: { create: { organizationId: org, status: 'APPROVED', reviewedById: 'synthetic-reviewer', reviewedAt: new Date(),
        membershipKind: 'PERSONAL', membershipReason: 'Synthetic', consentAt: new Date(), identityDocumentMime: 'image/png', identityDocument: new Uint8Array([1,2]) } } } })
  }
  await foundation.growthClubMember.createMany({ data: [{ clubId: club, userId: manager, role: 'MANAGER' }, { clubId: club, userId: reader }] })
  const phone='090'+String(10000000+Math.floor(Math.random()*9e7))
  await db.user.update({where:{id:admin},data:{phone,approvalStatus:'approved'}})
  await foundation.user.update({where:{id:admin},data:{phone}})
  const other=randomUUID()
  await foundation.organization.create({data:{id:other,name:'مجموعه دوم',slug:other}})
  const {spawnSync}=await import('node:child_process')
  const provision=(args=[],mobile=phone)=>spawnSync(process.execPath,['scripts/provision-app-admin.mjs',...args],{env:{...env,ROSHDANEH_ADMIN_PHONE:mobile,ROSHDANEH_ADMIN_USER_ID:admin,ROSHDANEH_ADMIN_ORG_ID:org}}).status
  assert.equal(provision(['--apply'],'09000000000'),1)
  assert.equal(provision(),0)
  assert.equal((await db.user.findUnique({where:{id:admin}})).isSuperuser,false)
  assert.equal(provision(['--apply']),0)
  assert.equal(provision(['--apply']),0)
  assert.equal(await db.governanceAudit.count({where:{targetId:admin}}),1)
  console.log('verified provisioning, mismatch refusal, dry run and retry')
  browser = await chromium.launch({ executablePath: env.CHROMIUM_PATH, headless: true, args: ['--disable-dev-shm-usage'] })
  const b=await login(reader,390), owner=await login(admin,1280)
  assert.equal((await b.request.get('/api/admin/users')).status(),403)
  assert.equal((await b.request.get('/api/admin/organizations')).status(),403)
  await b.goto('/dashboard/admin/users')
  await b.waitForURL('**/dashboard/access-denied')
  await owner.goto('/dashboard/admin/users')
  const choose=owner.locator('select').filter({has:owner.locator('option[value="'+other+'"]')})
  await Promise.all([owner.waitForEvent('load'), choose.selectOption(other,{timeout:25000})])
  assert.equal((await (await owner.request.get('/api/admin/organizations')).json()).current,other)
  console.log('owner scope switch and ordinary user denial verified')
  await owner.getByRole('button',{name:'جزئیات عضو آزمایشی '+reader.slice(0,8)}).first().click()
  await owner.locator('label').filter({hasText:'پیام‌ها'}).locator('input').first().uncheck()
  await owner.getByText('ذخیرهٔ دسترسی تب‌ها').click()
  await owner.locator('#governance-current-password').fill(password)
  const saved=owner.waitForResponse(r=>r.url().endsWith('/api/admin/users') && r.request().method()==='PATCH')
  await owner.getByText('تأیید درخواست',{exact:true}).click()
  assert.equal((await saved).status(),200)
  assert.equal((await b.request.get('/api/conversations')).status(),403)
  await b.goto('/dashboard/messages')
  await b.getByText('شما به این بخش دسترسی ندارید',{exact:true}).first().waitFor()
  console.log('desktop reauthentication, mobile direct page and API denial verified')
  const patch=async deniedTabs=>owner.request.patch('/api/admin/users',{headers:{Origin:baseURL},data:{id:reader,deniedTabs,reauthPassword:password}})
  assert.equal((await patch([])).status(),200)
  assert.equal((await b.request.get('/api/conversations')).status(),200)
  await b.goto('/dashboard/messages')
  assert.equal(new URL(b.url()).pathname,'/dashboard/messages')
  assert.equal(errors.length,0,JSON.stringify(errors.slice(0,1)))
  console.log('restoration without relogin verified')
}
try {await run()} finally {await browser?.close();await db.$disconnect();await foundation.$disconnect()}
