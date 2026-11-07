// seed-demo-org — سازمان دمو «گروه صنعتی نیلوفر پارس» برای پرزنت مشتری (SMO-M26 کارت ۱).
//
// چرا جدا از seed-demo.ts؟ seed-demo.ts داده‌ی عملیاتی (لید/سند/هزینه) روی workspace
// واقعی «aatilis» می‌سازد و هر بار آن را پاک و از نو می‌سازد. این فایل برعکس: یک
// workspace کاملاً جدا و ساختگی (`demo-niloofar-pars`) می‌سازد، «aatilis» را فقط
// **می‌خواند** (برای کپی ردیف tenant هوش مصنوعی) و هیچ‌وقت چیزی در آن نمی‌نویسد
// یا پاک نمی‌کند.
//
// ⚠️ هرگز روی NODE_ENV=production اجرا نشود.
// ⚠️ رمز ورود هیچ‌جا هاردکد نمی‌شود — از env ی DEMO_ORG_PASSWORD خوانده می‌شود.
//
// اجرا:
//   DEMO_ORG_PASSWORD=... pnpm --filter @atlas/database db:seed:demo-org:smart-org
//   دوباره‌اجرا idempotent است و رمز را هم به‌روز می‌کند (upsert با update رمز تازه).
//
// پاک‌سازی:
//   pnpm --filter @atlas/database db:seed:demo-org:smart-org -- --disable   (غیرفعال، داده می‌ماند)
//   pnpm --filter @atlas/database db:seed:demo-org:smart-org -- --purge    (حذف کامل، با تله‌ی append-only)

import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import {
  PrismaClient,
  WorkspaceKind,
  WorkspaceRole,
  OrgUnit,
  DeploymentKind,
  AiRoute,
} from '@prisma/smart-org-client'

const adapter = new PrismaPg({
  connectionString: process.env.SMART_ORG_DATABASE_URL,
})
const db = new PrismaClient({ adapter })

const DEMO_SLUG = 'demo-niloofar-pars'
const RETIRED_SUFFIX = ' (RETIRED)'

type MemberDef = {
  staffCode: string
  mobile: string
  email: string
  fullName: string
  jobTitle: string
  unit: OrgUnit
  isLead: boolean
  role: WorkspaceRole
  linuxUser: string | null
}

// ۱۲ عضو ساختگی — نام‌ها، سمت‌ها و واحدها عیناً «../PACK.md § سازمان دمو — تصمیم‌های
// تثبیت‌شده» و کارت ۱. هیچ نامی از همکار واقعی، «وارش» یا «شریف» نیست.
const MEMBERS: MemberDef[] = [
  { staffCode: 'NLF/01', mobile: '09120007001', email: 'nlf01@niloofarpars.demo', fullName: 'بهروز کیانی', jobTitle: 'مدیرعامل', unit: OrgUnit.MANAGEMENT, isLead: true, role: WorkspaceRole.OWNER, linuxUser: 'saeed' },
  { staffCode: 'NLF/02', mobile: '09120007002', email: 'nlf02@niloofarpars.demo', fullName: 'نگار صادقی', jobTitle: 'مدیر حقوقی و قرارداد', unit: OrgUnit.LEGAL, isLead: true, role: WorkspaceRole.ADMIN, linuxUser: null },
  { staffCode: 'NLF/03', mobile: '09120007003', email: 'nlf03@niloofarpars.demo', fullName: 'فرهاد رستمی', jobTitle: 'مدیر منابع انسانی', unit: OrgUnit.HR, isLead: true, role: WorkspaceRole.MANAGER, linuxUser: null },
  { staffCode: 'NLF/04', mobile: '09120007004', email: 'nlf04@niloofarpars.demo', fullName: 'سارا امینی', jobTitle: 'دفتر مدیریت پروژه', unit: OrgUnit.MANAGEMENT, isLead: false, role: WorkspaceRole.MANAGER, linuxUser: null },
  { staffCode: 'NLF/05', mobile: '09120007005', email: 'nlf05@niloofarpars.demo', fullName: 'کامران شفیعی', jobTitle: 'مدیر مالی', unit: OrgUnit.FINANCE, isLead: true, role: WorkspaceRole.MANAGER, linuxUser: null },
  { staffCode: 'NLF/06', mobile: '09120007006', email: 'nlf06@niloofarpars.demo', fullName: 'مریم طاهری', jobTitle: 'مدیر برند و طراحی', unit: OrgUnit.MARKETING, isLead: true, role: WorkspaceRole.MANAGER, linuxUser: null },
  { staffCode: 'NLF/07', mobile: '09120007007', email: 'nlf07@niloofarpars.demo', fullName: 'آرش نوروزی', jobTitle: 'مدیر وب‌سایت', unit: OrgUnit.TECH, isLead: true, role: WorkspaceRole.MEMBER, linuxUser: null },
  { staffCode: 'NLF/08', mobile: '09120007008', email: 'nlf08@niloofarpars.demo', fullName: 'ملیکا حیدری', jobTitle: 'مدیر محتوا و سئو', unit: OrgUnit.CONTENT, isLead: true, role: WorkspaceRole.MEMBER, linuxUser: null },
  { staffCode: 'NLF/09', mobile: '09120007009', email: 'nlf09@niloofarpars.demo', fullName: 'پویا اسدی', jobTitle: 'مدیر شبکه‌های اجتماعی', unit: OrgUnit.CONTENT, isLead: false, role: WorkspaceRole.MEMBER, linuxUser: null },
  { staffCode: 'NLF/10', mobile: '09120007010', email: 'nlf10@niloofarpars.demo', fullName: 'شیرین قاسمی', jobTitle: 'مدیر فروش و CRM', unit: OrgUnit.SALES, isLead: true, role: WorkspaceRole.MANAGER, linuxUser: null },
  { staffCode: 'NLF/11', mobile: '09120007011', email: 'nlf11@niloofarpars.demo', fullName: 'رامین یوسفی', jobTitle: 'کارشناس پشتیبانی', unit: OrgUnit.CUSTOMER, isLead: false, role: WorkspaceRole.MEMBER, linuxUser: null },
  { staffCode: 'NLF/12', mobile: '09120007012', email: 'nlf12@niloofarpars.demo', fullName: 'دلارا محسنی', jobTitle: 'کارشناس خرید و تأمین', unit: OrgUnit.PROCUREMENT, isLead: false, role: WorkspaceRole.MEMBER, linuxUser: null },
]

// اعضا ۰۲ تا ۰۶ — فقط همین‌ها StaffAiAccess می‌گیرند (ایستگاه zeynali، مسیر ۱).
const AI_ACCESS_STAFF_CODES = ['NLF/02', 'NLF/03', 'NLF/04', 'NLF/05', 'NLF/06']

async function seedDemo() {
  const password = process.env.DEMO_ORG_PASSWORD
  if (!password) {
    console.error('❌ env ی DEMO_ORG_PASSWORD خالی است — رمز ورود کاربرهای دمو هیچ‌جا هاردکد نمی‌شود.')
    console.error('   یک رمز قوی بده: DEMO_ORG_PASSWORD="…" pnpm --filter @atlas/database db:seed:demo-org:smart-org')
    process.exit(1)
  }
  const passwordHash = await bcrypt.hash(password, 10)

  console.log('🌱 Seeding سازمان دمو «گروه صنعتی نیلوفر پارس»...')

  const workspace = await db.workspace.upsert({
    where: { slug: DEMO_SLUG },
    update: {
      name: 'گروه صنعتی نیلوفر پارس',
      kind: WorkspaceKind.ORGANIZATION,
      deploymentKind: DeploymentKind.SAAS,
      partnerNote: 'DEMO',
      isActive: true,
    },
    create: {
      name: 'گروه صنعتی نیلوفر پارس',
      slug: DEMO_SLUG,
      kind: WorkspaceKind.ORGANIZATION,
      deploymentKind: DeploymentKind.SAAS,
      partnerNote: 'DEMO',
    },
  })

  let ownerUserId: string | null = null
  const membershipByStaffCode = new Map<string, string>()

  for (const m of MEMBERS) {
    const user = await db.user.upsert({
      where: { mobile: m.mobile },
      update: {
        fullName: m.fullName,
        email: m.email,
        passwordHash,
        linuxUser: m.linuxUser,
        isActive: true,
      },
      create: {
        mobile: m.mobile,
        fullName: m.fullName,
        email: m.email,
        passwordHash,
        linuxUser: m.linuxUser,
      },
    })
    if (m.staffCode === 'NLF/01') ownerUserId = user.id

    const membership = await db.membership.upsert({
      where: { userId_workspaceId: { userId: user.id, workspaceId: workspace.id } },
      update: {
        role: m.role,
        staffCode: m.staffCode,
        jobTitle: m.jobTitle,
        isActive: true,
      },
      create: {
        userId: user.id,
        workspaceId: workspace.id,
        role: m.role,
        staffCode: m.staffCode,
        jobTitle: m.jobTitle,
      },
    })
    membershipByStaffCode.set(m.staffCode, membership.id)

    await db.membershipUnit.upsert({
      where: { membershipId_unit: { membershipId: membership.id, unit: m.unit } },
      update: { isLead: m.isLead },
      create: { membershipId: membership.id, unit: m.unit, isLead: m.isLead },
    })
  }

  if (!ownerUserId) {
    // هیچ‌وقت نباید برسد — فقط محافظ است؛ NLF/01 همیشه در MEMBERS هست.
    throw new Error('عضو NLF/01 (مدیرعامل) ساخته نشد — grantedByUserId برای StaffAiAccess لازم است.')
  }

  console.log('🔐 StaffAiAccess برای اعضای ۰۲ تا ۰۶ (ایستگاه zeynali، مسیر ۱)...')
  for (const staffCode of AI_ACCESS_STAFF_CODES) {
    const membershipId = membershipByStaffCode.get(staffCode)
    if (!membershipId) continue
    await db.staffAiAccess.upsert({
      where: { membershipId_station: { membershipId, station: 'zeynali' } },
      update: {
        route: AiRoute.CLAUDE_CODE_OWNER,
        grantedByUserId: ownerUserId,
        revokedAt: null,
      },
      create: {
        membershipId,
        station: 'zeynali',
        route: AiRoute.CLAUDE_CODE_OWNER,
        grantedByUserId: ownerUserId,
      },
    })
  }

  console.log('🔗 کپی اشتراک tenant ی ai-hub از workspace ی «aatilis»...')
  const aatilisWorkspace = await db.workspace.findUnique({ where: { slug: 'aatilis' } })
  const aatilisLink = aatilisWorkspace
    ? await db.workspaceAiTenantLink.findUnique({ where: { workspaceId: aatilisWorkspace.id } })
    : null

  if (!aatilisLink) {
    console.warn('⚠️  ردیف WorkspaceAiTenantLink ی «aatilis» پیدا نشد — چارت و کاربران دمو ساخته شدند ولی چت کار نمی‌کند.')
  } else {
    await db.workspaceAiTenantLink.upsert({
      where: { workspaceId: workspace.id },
      update: {
        aiTenantId: aatilisLink.aiTenantId,
        apiTokenEnc: aatilisLink.apiTokenEnc,
      },
      create: {
        workspaceId: workspace.id,
        aiTenantId: aatilisLink.aiTenantId,
        apiTokenEnc: aatilisLink.apiTokenEnc,
      },
    })
  }

  const counts = {
    memberships: await db.membership.count({ where: { workspaceId: workspace.id } }),
    units: await db.membershipUnit.count({ where: { membership: { workspaceId: workspace.id } } }),
    aiAccess: await db.staffAiAccess.count({
      where: { membership: { workspaceId: workspace.id }, revokedAt: null },
    }),
  }

  console.log('')
  console.log(`   عضو: ${counts.memberships} — واحد: ${counts.units} — دسترسی AI فعال: ${counts.aiAccess}`)
  console.log('✅ seed دمو «گروه صنعتی نیلوفر پارس» کامل شد.')
}

async function disableDemo() {
  const workspace = await db.workspace.findUnique({ where: { slug: DEMO_SLUG } })
  if (!workspace) {
    console.log('ℹ️  workspace ی دمو وجود ندارد — کاری برای غیرفعال‌کردن نیست.')
    console.log('✅ seed دمو «گروه صنعتی نیلوفر پارس» کامل شد.')
    return
  }

  await db.workspace.update({ where: { id: workspace.id }, data: { isActive: false } })
  await db.membership.updateMany({ where: { workspaceId: workspace.id }, data: { isActive: false } })
  await db.staffAiAccess.updateMany({
    where: { revokedAt: null, membership: { workspaceId: workspace.id } },
    data: { revokedAt: new Date() },
  })

  console.log('🔌 سازمان دمو غیرفعال شد (داده‌ها دست‌نخورده ماندند).')
  console.log('✅ seed دمو «گروه صنعتی نیلوفر پارس» کامل شد.')
}

async function purgeDemo() {
  const workspace = await db.workspace.findUnique({ where: { slug: DEMO_SLUG } })
  if (!workspace) {
    console.log('ℹ️  workspace ی دمو وجود ندارد — کاری برای پاک‌سازی نیست.')
    console.log('✅ seed دمو «گروه صنعتی نیلوفر پارس» کامل شد.')
    return
  }

  const memberships = await db.membership.findMany({
    where: { workspaceId: workspace.id },
    select: { id: true, userId: true },
  })
  const membershipIds = memberships.map((m) => m.id)
  const userIds = [...new Set(memberships.map((m) => m.userId))]

  const conversations = await db.chatConversation.findMany({
    where: { workspaceId: workspace.id },
    select: { id: true },
  })
  const conversationIds = conversations.map((c) => c.id)

  console.log('🧹 پاک‌سازی سازمان دمو «گروه صنعتی نیلوفر پارس»...')

  if (conversationIds.length > 0) {
    await db.chatMessage.deleteMany({ where: { conversationId: { in: conversationIds } } })
    await db.chatConversation.deleteMany({ where: { id: { in: conversationIds } } })
  }
  if (membershipIds.length > 0) {
    await db.staffAiAccess.deleteMany({ where: { membershipId: { in: membershipIds } } })
    await db.membershipUnit.deleteMany({ where: { membershipId: { in: membershipIds } } })
  }
  await db.membership.deleteMany({ where: { workspaceId: workspace.id } })
  await db.workspaceAiTenantLink.deleteMany({ where: { workspaceId: workspace.id } })
  await db.workspace.delete({ where: { id: workspace.id } })

  // ردیف User فقط وقتی حذف می‌شود که هیچ ارجاع append-only/لاگی نداشته باشد —
  // وگرنه تله‌ی append-only می‌خورد (../../testing/BROWSER_NOTES.md). این سنجش
  // عمداً global است (نه فقط workspace ی دمو) چون این جدول‌ها FK به User دارند، نه workspace.
  for (const userId of userIds) {
    const [auditCount, accessLogCount, notificationCount, chatCount] = await Promise.all([
      db.consoleAuditLog.count({ where: { actorUserId: userId } }),
      db.accessLog.count({ where: { userId } }),
      db.notification.count({ where: { userId } }),
      db.chatConversation.count({ where: { ownerUserId: userId } }),
    ])

    if (auditCount === 0 && accessLogCount === 0 && notificationCount === 0 && chatCount === 0) {
      await db.user.delete({ where: { id: userId } })
    } else {
      const user = await db.user.findUniqueOrThrow({ where: { id: userId } })
      if (!user.fullName.endsWith(RETIRED_SUFFIX)) {
        await db.user.update({
          where: { id: userId },
          data: { isActive: false, fullName: `${user.fullName}${RETIRED_SUFFIX}` },
        })
      } else {
        await db.user.update({ where: { id: userId }, data: { isActive: false } })
      }
    }
  }

  console.log('🗑️  سازمان دمو پاک شد.')
  console.log('✅ seed دمو «گروه صنعتی نیلوفر پارس» کامل شد.')
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed-demo-org روی production اجرا نمی‌شود.')
  }

  const argv = process.argv.slice(2)
  if (argv.includes('--purge')) {
    await purgeDemo()
  } else if (argv.includes('--disable')) {
    await disableDemo()
  } else {
    await seedDemo()
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
