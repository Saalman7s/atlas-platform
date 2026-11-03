// ساخت/حذف یک دستهٔ ثابت و قابل‌شناسایی از کاربرهای «تست» روی هر محیط — از جمله
// production — بدون دست‌زدن به هیچ داده‌ی موجودِ دیگر (VKL-M8-2).
//
// چرا جدا از seed.ts/seed-demo.ts/seed-demo-users.ts: آن سه TypeScript‌اند (ایمیج
// تولیدی `tsx`/`ts-node` ندارد)، `seed.ts` کل دیتابیس را TRUNCATE می‌کند، و
// seed-demo-users.ts به تنانت/کاربرهای seed.ts (`sample`, `09120000001..06`) وابسته
// است — هیچ‌کدام روی production قابل اجرا نیستند (PVE1_DEPLOY.md §۴-۳: «کاربران seed
// توسعه را روی سرور تولیدی نساز» خط قرمز است).
//
// این فایل مستقل است: تنانت و کاربرهای خودش را می‌سازد، به‌هیچ داده‌ی seed وابسته
// نیست، و .mjs است تا با node خالیِ داخل ایمیج اجرا شود (الگوی create-demo-tenant.mjs
// و create-platform-admin.mjs همین پوشه).
//
// ⚠️ تفاوت کلیدی با create-demo-tenant.mjs: آن فایل داده‌ی عملیاتیِ تنانتش را هر بار
// deleteMany-و-از-نو می‌کند. این فایل فقط افزودنی است — هیچ‌وقت deleteMany/updateMany
// روی ردیفی که مال خودش نیست صدا نمی‌زند؛ اجرای دوباره idempotent است (upsert/find-
// then-create روی شناسه‌های ثابت زیر)، نه پاک‌-و-بازساخت.
//
// شناسه‌های ثابت و رزروشده (در کد ثابت‌اند، نه env — طبق کارت، بدون تغییر schema):
//   تنانت:   slug=atlas-test-users (داخلی، در UI دیده نمی‌شود) — نام نمایشیِ واقعی‌نما
//   موبایل‌ها: 09120000090..094 — زیربازه‌ی تازه‌ی دامنهٔ تستِ 0912000xxxx که
//             seed.ts (000..006) و seed-demo-users.ts (010..013) از قبل گرفته‌اند؛
//             این بازه (090..094) هرگز با آن‌ها برخورد نمی‌کند، حتی اگر هر دو روی
//             یک دیتابیس اجرا شوند.
//   اسلاگ رزومه / شماره‌ی پرونده: اسم‌پایه و واقعی‌نما (VKL-M9-3) — مقادیر قبلی
//             (test-atlas-test-users-*, TEST-0000001, نام‌های با پیشوند [تست]) در
//             *_LEGACY زیر نگه داشته شده‌اند تا رکوردهای همین اسکریپت که از قبل با
//             آن نام‌ها روی production ساخته شده‌اند، در اجرای بعدی سرجا بازنام‌گذاری
//             شوند (relabel-in-place) نه این‌که برخورد بخورند.
// هر رکورد تازه‌ساخته‌شده یا در فهرست موبایل‌های بالا است، یا با فیلتر tenantId روی
// همین تنانت/profileId روی همین رزومه‌ها قابل‌شناسایی‌ست — دقیقاً همان مرز که --remove
// برای حذف استفاده می‌کند. شناسایی هنوز با کلیدهای غیرنمایشی (موبایل/slug تنانت)
// است، نه با نام — پس تغییر نام‌های زیر --remove را خراب نمی‌کند.
//
// اجرا روی سرور (فایل داخل ایمیج در prisma/vakil-yar/ است):
//   docker exec -e TEST_USERS_PASSWORD='...' vakalatkhaneh-app \
//     node prisma/vakil-yar/create-test-users.mjs [--dry-run] [--remove]
//
// --dry-run   فقط می‌شمارد؛ هیچ نوشتنی به دیتابیس نمی‌زند (رمز هم لازم نیست).
// --remove    دقیقاً همین رکوردها و وابسته‌هایشان را حذف می‌کند — هیچ‌چیز دیگر.
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/vakil-yar-client'

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

const DRY = process.argv.includes('--dry-run')
const REMOVE = process.argv.includes('--remove')

const TENANT_SLUG = 'atlas-test-users'
const TENANT_NAME = 'مؤسسه‌ی حقوقی عدالت‌پژوهان'
const TENANT_NAME_LEGACY = ['[تست] مؤسسه‌ی آزمایشی atlas-test-users']
const CASE_NUMBER = '1404099873400901'
const CASE_NUMBER_LEGACY = ['TEST-0000001']
const SUP_SLUG = 'بهمن-صادقی'
const SUP_SLUG_LEGACY = ['test-atlas-test-users-supervisor']
const IND_SLUG = 'نرگس-کاظمی'
const IND_SLUG_LEGACY = ['test-atlas-test-users-independent']

// پنج هویت رزروشده. ترتیب تصادفی نیست — هرکدام یک نقش/حالت محصول را پوشش می‌دهد،
// همان روحِ seed-demo-users.ts ولی مستقل از آن. نام‌ها واقعی‌نما و بدون کلمه‌ی نقش‌اند
// (VKL-M9-3) — شناسایی با موبایل ثابت است، نه با نام.
const PEOPLE = [
  { slot: 'SUPERVISOR', mobile: '09120000090', fullName: 'بهمن صادقی', roleKey: 'SUPERVISOR', planKey: 'supervisor-basic' },
  { slot: 'INDEPENDENT', mobile: '09120000091', fullName: 'نرگس کاظمی', roleKey: 'INDEPENDENT', planKey: 'independent-basic' },
  { slot: 'TRAINEE', mobile: '09120000092', fullName: 'امیرحسین طاهری', roleKey: 'TRAINEE', planKey: 'trainee-basic' },
  { slot: 'STAFF', mobile: '09120000093', fullName: 'زهرا مرادی', roleKey: 'STAFF', grants: ['client.manage', 'client.notify'] },
]
const PLATFORM_ADMIN_MOBILE = '09120000094'
const PLATFORM_ADMIN_NAME = 'رضا کیانی'

const TEST_MOBILES = [...PEOPLE.map((p) => p.mobile), PLATFORM_ADMIN_MOBILE]

const counts = {}
const bump = (key, n = 1) => { counts[key] = (counts[key] || 0) + n }
const log = (...a) => console.log(...a)

/** کاربرِ موجود با این موبایل واقعاً مال ماست؟ اگر نه، با خطا متوقف می‌شود — هیچ
 * حساب واقعی ربوده نمی‌شود. (مطابق محافظِ create-demo-tenant.mjs، سخت‌گیرانه‌تر چون
 * اینجا حتی اجازه‌ی override هم نمی‌دهیم — این موبایل‌ها رزروِ همین اسکریپت‌اند.) */
function assertMobileIsOurs(existingUser, mobile, slot) {
  if (!existingUser) return
  if (mobile === PLATFORM_ADMIN_MOBILE) {
    if (existingUser.platformAdmin && existingUser.platformAdmin.role !== 'ADMIN') {
      throw new Error(`${mobile} مدیر سامانه با نقش ${existingUser.platformAdmin.role} است — مال این اسکریپت نیست. یک موبایل تست دیگر لازم است.`)
    }
  } else if (existingUser.platformAdmin) {
    throw new Error(`${mobile} (${slot}) مدیر سامانه است — این اسکریپت رمزش را عوض نمی‌کند.`)
  }
  const foreign = (existingUser.memberships || []).find((m) => m.tenant.slug !== TENANT_SLUG)
  if (foreign) {
    throw new Error(`${mobile} (${slot}) عضو مؤسسه‌ی «${foreign.tenant.slug}» است — این موبایل مال کاربر واقعی دیگری است، نه تست.`)
  }
}

/** فقط می‌خواند، چیزی نمی‌نویسد — برای اینکه خطای یک موبایل/اسلاگ نیمه‌کاره‌ی دیگری
 * (مثل تنانت) را پشت سر نگذارد. اگر این مرحله پاس شود، بعدش هیچ guard دیگری رد
 * نمی‌شود، پس نوشتن‌های واقعی atomically «همه یا هیچ» می‌مانند.
 *
 * رمز را فقط وقتی لازم می‌داند که واقعاً کاربر تازه‌ای در کار باشد (VKL-M9-3):
 * یک اجرای صرفاً بازنام‌گذاری — همه‌ی موبایل‌ها از قبل موجودند، فقط نام/اسلاگ/شماره‌ی
 * پرونده عوض می‌شود — دیگر TEST_USERS_PASSWORD نمی‌خواهد و رمز هیچ‌کس را دست نمی‌زند
 * (ensureUser فقط برای کاربر تازه از passwordHash استفاده می‌کند، نه برای به‌روزرسانی). */
async function validateBeforeWrite() {
  const existingTenant = await db.tenant.findUnique({ where: { slug: TENANT_SLUG } })
  if (existingTenant && existingTenant.name !== TENANT_NAME && !TENANT_NAME_LEGACY.includes(existingTenant.name)) {
    throw new Error(`مؤسسه‌ای با اسلاگ «${TENANT_SLUG}» هست ولی نامش «${existingTenant.name}» است، نه مؤسسه‌ی تست — دست نمی‌زنیم.`)
  }

  let needsPassword = false
  for (const mobile of TEST_MOBILES) {
    const existing = await db.user.findUnique({
      where: { mobile },
      include: { platformAdmin: true, memberships: { include: { tenant: true } } },
    })
    assertMobileIsOurs(existing, mobile, mobile === PLATFORM_ADMIN_MOBILE ? 'PLATFORM_ADMIN' : mobile)
    if (!existing) needsPassword = true
  }

  if (needsPassword && !DRY) {
    const password = process.env.TEST_USERS_PASSWORD
    if (!password || password.length < 8) throw new Error('حداقل یک کاربر تست هنوز ساخته نشده — TEST_USERS_PASSWORD لازم است و باید حداقل ۸ کاراکتر باشد.')
    if (password === '123456') throw new Error('رمز توسعه روی این اسکریپت مجاز نیست.')
  }

  for (const [slug, mobile] of [[SUP_SLUG, PEOPLE[0].mobile], [IND_SLUG, PEOPLE[1].mobile]]) {
    const bySlug = await db.lawyerProfile.findUnique({ where: { slug }, include: { user: true } })
    if (bySlug && bySlug.user.mobile !== mobile) {
      throw new Error(`اسلاگ رزومه «${slug}» قبلاً مال کاربر دیگری (${bySlug.user.mobile}) است — مال این اسکریپت نیست.`)
    }
  }

  return needsPassword
}

async function ensureTenant() {
  const existing = await db.tenant.findUnique({ where: { slug: TENANT_SLUG } })
  if (existing) {
    bump('tenant.existing')
    if (!DRY && existing.name !== TENANT_NAME) {
      await db.tenant.update({ where: { id: existing.id }, data: { name: TENANT_NAME } })
      log(`✏️  نام مؤسسه‌ی تست بازنام‌گذاری شد — «${existing.name}» → «${TENANT_NAME}»`)
      bump('tenant.relabeled')
      return { ...existing, name: TENANT_NAME }
    }
    return existing
  }
  bump('tenant.created')
  if (DRY) return { id: '(dry-run)' }
  const tenant = await db.tenant.create({
    data: { name: TENANT_NAME, slug: TENANT_SLUG, isSolo: false, settings: { create: { smsProvider: 'sms-ir' } } },
  })
  log(`🏢 مؤسسه‌ی تست ساخته شد — ${TENANT_SLUG}`)
  return tenant
}

async function ensureUser(mobile, fullName, passwordHash, slot) {
  const existing = await db.user.findUnique({
    where: { mobile },
    include: { platformAdmin: true, memberships: { include: { tenant: true } } },
  })
  assertMobileIsOurs(existing, mobile, slot)
  if (existing) {
    bump('user.existing')
    if (!DRY) await db.user.update({ where: { id: existing.id }, data: { fullName, active: true } })
    return existing
  }
  bump('user.created')
  if (DRY) return { id: `(dry-run:${mobile})` }
  const user = await db.user.create({ data: { mobile, fullName, passwordHash, active: true } })
  log(`👤 ${fullName} — ${mobile}`)
  return user
}

async function ensureMembership(userId, tenantId, roleKey) {
  if (DRY && String(userId).startsWith('(dry-run') ) { bump('membership.created'); return { id: '(dry-run)' } }
  const existing = await db.membership.findUnique({ where: { userId_tenantId: { userId, tenantId } } })
  if (existing) {
    bump('membership.existing')
    if (!DRY && existing.roleKey !== roleKey) await db.membership.update({ where: { id: existing.id }, data: { roleKey } })
    return existing
  }
  bump('membership.created')
  if (DRY) return { id: '(dry-run)' }
  return db.membership.create({ data: { userId, tenantId, roleKey } })
}

async function ensureGrant(membershipId, capability) {
  if (DRY && String(membershipId).startsWith('(dry-run')) { bump('grant.created'); return }
  const existing = await db.permissionGrant.findUnique({ where: { membershipId_capability: { membershipId, capability } } })
  if (existing) { bump('grant.existing'); return }
  bump('grant.created')
  if (!DRY) await db.permissionGrant.create({ data: { membershipId, capability } })
}

async function ensureSubscription(userId, planKey) {
  if (DRY && String(userId).startsWith('(dry-run')) { bump('subscription.created'); return }
  const existing = await db.subscription.findFirst({ where: { userId } })
  if (existing) {
    bump('subscription.existing')
    if (!DRY && (existing.planKey !== planKey || existing.expiresAt !== null)) {
      await db.subscription.update({ where: { id: existing.id }, data: { planKey, expiresAt: null } })
    }
    return
  }
  bump('subscription.created')
  if (!DRY) await db.subscription.create({ data: { userId, planKey } })
}

async function ensurePlatformAdmin(userId) {
  if (DRY && String(userId).startsWith('(dry-run')) { bump('platformAdmin.created'); return }
  const existing = await db.platformAdmin.findUnique({ where: { userId } })
  if (existing) { bump('platformAdmin.existing'); return existing }
  bump('platformAdmin.created')
  if (DRY) return null
  return db.platformAdmin.create({ data: { userId, role: 'ADMIN' } })
}

async function ensureProfile(userId, slug, legacySlugs, status, data, reviewerUserId) {
  if (DRY && String(userId).startsWith('(dry-run')) { bump('profile.created'); return { id: '(dry-run)' } }
  const existing = await db.lawyerProfile.findUnique({ where: { userId } })
  if (existing) {
    if (existing.slug !== slug) {
      if (!legacySlugs.includes(existing.slug)) {
        throw new Error(`پروفایل کاربر ${userId} اسلاگ «${existing.slug}» دارد، نه «${slug}» — مال این اسکریپت نیست.`)
      }
      if (!DRY) {
        await db.lawyerProfile.update({ where: { id: existing.id }, data: { slug, bio: data.bio, city: data.city, province: data.province } })
        log(`✏️  اسلاگ رزومه بازنام‌گذاری شد — «${existing.slug}» → «${slug}»`)
      }
      bump('profile.relabeled')
      return { ...existing, slug }
    }
    if (!DRY && existing.bio !== data.bio) {
      await db.lawyerProfile.update({ where: { id: existing.id }, data: { bio: data.bio } })
    }
    bump('profile.existing')
    return existing
  }
  const bySlug = await db.lawyerProfile.findUnique({ where: { slug } })
  if (bySlug) throw new Error(`اسلاگ رزومه «${slug}» قبلاً مال کاربر دیگری است.`)
  bump('profile.created')
  if (DRY) return { id: '(dry-run)' }
  const profile = await db.lawyerProfile.create({ data: { userId, slug, status, ...data } })
  if (status === 'PUBLISHED' || status === 'SUBMITTED') {
    await db.profileReviewLog.create({ data: { profileId: profile.id, action: 'SUBMITTED', reviewedByUserId: null } })
    bump('reviewLog.created')
    if (status === 'PUBLISHED') {
      await db.profileReviewLog.create({ data: { profileId: profile.id, action: 'APPROVED', reviewedByUserId: reviewerUserId } })
      bump('reviewLog.created')
    }
  }
  return profile
}

async function ensureClient(tenantId, mobile, data) {
  if (DRY && String(tenantId) === '(dry-run)') { bump('client.created'); return { id: '(dry-run)' } }
  const existing = await db.client.findFirst({ where: { tenantId, mobile } })
  if (existing) {
    bump('client.existing')
    if (!DRY && (existing.fullName !== data.fullName || existing.note !== data.note)) {
      await db.client.update({ where: { id: existing.id }, data: { fullName: data.fullName, note: data.note } })
    }
    return existing
  }
  bump('client.created')
  if (DRY) return { id: '(dry-run)' }
  return db.client.create({ data: { tenantId, mobile, ...data } })
}

async function main() {
  log(REMOVE ? '🧹 حذف کاربرهای تست…' : '🌱 ساخت کاربرهای تست…', DRY ? '(dry-run — فقط شمارش)' : '')

  if (REMOVE) return runRemove()
  return runCreate()
}

async function runCreate() {
  const needsPassword = await validateBeforeWrite()

  let passwordHash = null
  if (!DRY && needsPassword) {
    passwordHash = await bcrypt.hash(process.env.TEST_USERS_PASSWORD, 10)
  }

  const tenant = await ensureTenant()

  const slots = {}
  for (const p of PEOPLE) {
    const user = await ensureUser(p.mobile, p.fullName, passwordHash, p.slot)
    const membership = await ensureMembership(user.id, tenant.id, p.roleKey)
    if (p.grants) {
      for (const capability of p.grants) await ensureGrant(membership.id, capability)
    } else {
      await ensureSubscription(user.id, p.planKey)
    }
    slots[p.slot] = { ...p, userId: user.id, membershipId: membership.id }
  }

  const adminUser = await ensureUser(PLATFORM_ADMIN_MOBILE, PLATFORM_ADMIN_NAME, passwordHash, 'PLATFORM_ADMIN')
  await ensurePlatformAdmin(adminUser.id)

  const sup = slots.SUPERVISOR
  const ind = slots.INDEPENDENT
  const tra = slots.TRAINEE

  await ensureProfile(sup.userId, SUP_SLUG, SUP_SLUG_LEGACY, 'PUBLISHED', {
    bio: 'وکیل پایه یک دادگستری با سابقه‌ی فعالیت در دعاوی حقوقی و قراردادها، سرپرست تیم وکلای مؤسسه.',
    city: 'تهران', province: 'تهران', serviceMethods: ['ONLINE'], templateKey: 'classic', publishedAt: new Date(),
  }, adminUser.id)

  await ensureProfile(ind.userId, IND_SLUG, IND_SLUG_LEGACY, 'SUBMITTED', {
    bio: 'وکیل مستقل با تمرکز بر دعاوی حقوقی و خانواده.',
    city: 'تهران', province: 'تهران', serviceMethods: ['ONLINE'],
  }, adminUser.id)

  const client = await ensureClient(tenant.id, '09150000090', {
    fullName: 'یوسف رستمی', note: 'موکل اول مؤسسه — پرونده‌ی پایه.',
  })

  const CASE_FIELDS = {
    caseNumber: CASE_NUMBER, branch: 'شعبه ۵', court: 'دادگاه عمومی حقوقی تهران', caseType: 'OTHER',
    opposingParty: 'کامران شریفی', subject: 'مطالبه‌ی وجه قرارداد', status: 'OPEN',
  }

  let caseRow
  if (DRY && String(tenant.id) === '(dry-run)') {
    bump('case.created')
  } else {
    caseRow = await db.case.findFirst({ where: { tenantId: tenant.id, caseNumber: { in: [CASE_NUMBER, ...CASE_NUMBER_LEGACY] } } })
    if (caseRow) {
      if (caseRow.caseNumber !== CASE_NUMBER) {
        bump('case.relabeled')
        if (!DRY) {
          caseRow = await db.case.update({ where: { id: caseRow.id }, data: CASE_FIELDS })
          log(`✏️  شماره‌ی پرونده‌ی تست بازنام‌گذاری شد — «${CASE_NUMBER_LEGACY.join(',')}» → «${CASE_NUMBER}»`)
        }
      } else {
        bump('case.existing')
      }
    } else {
      bump('case.created')
      if (!DRY) {
        caseRow = await db.case.create({
          data: {
            tenantId: tenant.id, clientId: client.id, ownerMembershipId: sup.membershipId, assignedMembershipId: tra.membershipId,
            ...CASE_FIELDS,
          },
        })
      }
    }
  }

  const SESSION_NOTE = 'جلسه‌ی رسیدگی'
  const TX_DESCRIPTION = 'حق‌الوکاله مرحله‌ی بدوی'
  const TX_AMOUNT = 15_000_000
  const CHECKLIST_TITLE = 'پیگیری ابلاغ اوراق قضایی'

  if (caseRow) {
    const session = await db.courtSession.findFirst({ where: { caseId: caseRow.id } })
    if (session) {
      bump('session.existing')
      if (!DRY && session.note !== SESSION_NOTE) await db.courtSession.update({ where: { id: session.id }, data: { note: SESSION_NOTE } })
    } else { bump('session.created'); if (!DRY) await db.courtSession.create({ data: { tenantId: tenant.id, caseId: caseRow.id, sessionAt: new Date(Date.now() + 7 * 86400000), note: SESSION_NOTE } }) }

    const tx = await db.transaction.findFirst({ where: { tenantId: tenant.id, caseId: caseRow.id } })
    if (tx) {
      bump('transaction.existing')
      if (!DRY && (tx.description !== TX_DESCRIPTION || tx.amount !== TX_AMOUNT)) {
        await db.transaction.update({ where: { id: tx.id }, data: { description: TX_DESCRIPTION, amount: TX_AMOUNT } })
      }
    } else { bump('transaction.created'); if (!DRY) await db.transaction.create({ data: { tenantId: tenant.id, membershipId: sup.membershipId, caseId: caseRow.id, clientId: client.id, type: 'INCOME', amount: TX_AMOUNT, description: TX_DESCRIPTION } }) }

    const checklist = await db.checklistItem.findFirst({ where: { tenantId: tenant.id, caseId: caseRow.id } })
    if (checklist) {
      bump('checklist.existing')
      if (!DRY && checklist.title !== CHECKLIST_TITLE) await db.checklistItem.update({ where: { id: checklist.id }, data: { title: CHECKLIST_TITLE } })
    } else { bump('checklist.created'); if (!DRY) await db.checklistItem.create({ data: { tenantId: tenant.id, membershipId: tra.membershipId, assignedByMembershipId: sup.membershipId, caseId: caseRow.id, title: CHECKLIST_TITLE, done: false } }) }
  } else if (DRY) {
    bump('session.created'); bump('transaction.created'); bump('checklist.created')
  }

  log('')
  log(DRY ? '📋 شمارش (dry-run):' : '✅ کاربرهای تست آماده‌اند:')
  for (const [k, v] of Object.entries(counts)) log(`   ${k}: ${v}`)
  if (!DRY) {
    log('')
    log('   موبایل‌های تست:')
    for (const p of PEOPLE) log(`     ${p.mobile} — ${p.fullName} · ${p.roleKey}`)
    log(`     ${PLATFORM_ADMIN_MOBILE} — ${PLATFORM_ADMIN_NAME} · PlatformAdmin:ADMIN`)
  }
}

async function runRemove() {
  const tenant = await db.tenant.findUnique({ where: { slug: TENANT_SLUG } })
  const users = await db.user.findMany({ where: { mobile: { in: TEST_MOBILES } } })
  const userIds = users.map((u) => u.id)

  if (!tenant && userIds.length === 0) {
    log('چیزی برای حذف نبود — نه تنانت تست و نه کاربر تست پیدا شد.')
    return
  }

  const profiles = userIds.length ? await db.lawyerProfile.findMany({ where: { userId: { in: userIds } } }) : []
  const profileIds = profiles.map((p) => p.id)
  const cases = tenant ? await db.case.findMany({ where: { tenantId: tenant.id } }) : []
  const caseIds = cases.map((c) => c.id)
  const posts = tenant ? await db.lawyerPost.findMany({ where: { tenantId: tenant.id } }) : []
  const postIds = posts.map((p) => p.id)
  const memberships = userIds.length ? await db.membership.findMany({ where: { userId: { in: userIds } } }) : []
  const membershipIds = memberships.map((m) => m.id)
  const platformAdmins = userIds.length ? await db.platformAdmin.findMany({ where: { userId: { in: userIds } } }) : []
  const platformAdminIds = platformAdmins.map((a) => a.id)

  const scope = { tenantId: tenant?.id, caseIds, postIds, profileIds, membershipIds, userIds, platformAdminIds }

  const plan = [
    ['postReviewLog', () => db.postReviewLog.deleteMany({ where: { postId: { in: scope.postIds } } })],
    ['lawyerPost', () => db.lawyerPost.deleteMany({ where: { id: { in: scope.postIds } } })],
    ['profileReviewLog', () => db.profileReviewLog.deleteMany({ where: { profileId: { in: scope.profileIds } } })],
    ['lawyerEducation', () => db.lawyerEducation.deleteMany({ where: { profileId: { in: scope.profileIds } } })],
    ['lawyerWorkExperience', () => db.lawyerWorkExperience.deleteMany({ where: { profileId: { in: scope.profileIds } } })],
    ['lawyerCertification', () => db.lawyerCertification.deleteMany({ where: { profileId: { in: scope.profileIds } } })],
    ['lawyerPublication', () => db.lawyerPublication.deleteMany({ where: { profileId: { in: scope.profileIds } } })],
    ['lawyerLanguage', () => db.lawyerLanguage.deleteMany({ where: { profileId: { in: scope.profileIds } } })],
    ['lawyerAssociationMembership', () => db.lawyerAssociationMembership.deleteMany({ where: { profileId: { in: scope.profileIds } } })],
    ['lawyerProfile', () => db.lawyerProfile.deleteMany({ where: { id: { in: scope.profileIds } } })],
    ['courtSession', () => db.courtSession.deleteMany({ where: { caseId: { in: scope.caseIds } } })],
    ['transaction', () => db.transaction.deleteMany({ where: { tenantId: scope.tenantId } })],
    ['checklistItem', () => db.checklistItem.deleteMany({ where: { tenantId: scope.tenantId } })],
    ['case', () => db.case.deleteMany({ where: { tenantId: scope.tenantId } })],
    ['client', () => db.client.deleteMany({ where: { tenantId: scope.tenantId } })],
    ['subscription', () => db.subscription.deleteMany({ where: { userId: { in: scope.userIds } } })],
    ['permissionGrant', () => db.permissionGrant.deleteMany({ where: { membershipId: { in: scope.membershipIds } } })],
    ['platformPermissionGrant', () => db.platformPermissionGrant.deleteMany({ where: { platformAdminId: { in: scope.platformAdminIds } } })],
    ['platformAdmin', () => db.platformAdmin.deleteMany({ where: { id: { in: scope.platformAdminIds } } })],
    ['membership', () => db.membership.deleteMany({ where: { id: { in: scope.membershipIds } } })],
    ['user', () => db.user.deleteMany({ where: { id: { in: scope.userIds } } })],
    ['tenantSettings', () => db.tenantSettings.deleteMany({ where: { tenantId: scope.tenantId } })],
    ['tenant', () => db.tenant.deleteMany({ where: { id: scope.tenantId } })],
  ]

  // شمارش دقیق پیش از حذف — همان مجموعه‌ای که بالا ساخته‌ایم، نه یک count جدا که
  // می‌تواند با race دیگری ناهم‌خوان شود.
  const exact = {
    postReviewLog: postIds.length ? await db.postReviewLog.count({ where: { postId: { in: postIds } } }) : 0,
    lawyerPost: postIds.length,
    profileReviewLog: profileIds.length ? await db.profileReviewLog.count({ where: { profileId: { in: profileIds } } }) : 0,
    lawyerProfileChildren: profileIds.length
      ? await Promise.all([
          db.lawyerEducation.count({ where: { profileId: { in: profileIds } } }),
          db.lawyerWorkExperience.count({ where: { profileId: { in: profileIds } } }),
          db.lawyerCertification.count({ where: { profileId: { in: profileIds } } }),
          db.lawyerPublication.count({ where: { profileId: { in: profileIds } } }),
          db.lawyerLanguage.count({ where: { profileId: { in: profileIds } } }),
          db.lawyerAssociationMembership.count({ where: { profileId: { in: profileIds } } }),
        ]).then((a) => a.reduce((s, n) => s + n, 0))
      : 0,
    lawyerProfile: profileIds.length,
    courtSession: caseIds.length ? await db.courtSession.count({ where: { caseId: { in: caseIds } } }) : 0,
    transaction: tenant ? await db.transaction.count({ where: { tenantId: tenant.id } }) : 0,
    checklistItem: tenant ? await db.checklistItem.count({ where: { tenantId: tenant.id } }) : 0,
    case: caseIds.length,
    client: tenant ? await db.client.count({ where: { tenantId: tenant.id } }) : 0,
    subscription: userIds.length ? await db.subscription.count({ where: { userId: { in: userIds } } }) : 0,
    permissionGrant: membershipIds.length ? await db.permissionGrant.count({ where: { membershipId: { in: membershipIds } } }) : 0,
    platformPermissionGrant: platformAdminIds.length ? await db.platformPermissionGrant.count({ where: { platformAdminId: { in: platformAdminIds } } }) : 0,
    platformAdmin: platformAdminIds.length,
    membership: membershipIds.length,
    user: userIds.length,
    tenantSettings: tenant ? await db.tenantSettings.count({ where: { tenantId: tenant.id } }) : 0,
    tenant: tenant ? 1 : 0,
  }

  log(DRY ? '📋 شمارش (dry-run — چیزی حذف نمی‌شود):' : '🧹 در حال حذف…')
  for (const [k, v] of Object.entries(exact)) log(`   ${k}: ${v}`)

  if (DRY) return

  for (const [name, run] of plan) {
    const needsIds = name === 'postReviewLog' || name === 'lawyerPost' ? scope.postIds.length
      : name === 'profileReviewLog' || name.startsWith('lawyer') ? scope.profileIds.length
      : name === 'courtSession' ? scope.caseIds.length
      : name === 'case' || name === 'transaction' || name === 'checklistItem' || name === 'client' || name === 'tenantSettings' ? Boolean(scope.tenantId)
      : name === 'subscription' || name === 'membership' || name === 'user' ? scope.userIds.length
      : name === 'platformAdmin' || name === 'platformPermissionGrant' ? scope.platformAdminIds.length
      : name === 'tenant' ? Boolean(scope.tenantId)
      : true
    if (!needsIds) continue
    await run()
  }

  log('✅ حذف کامل شد.')
}

main()
  .catch((e) => { console.error('❌', e.message); process.exit(1) })
  .finally(() => db.$disconnect())
