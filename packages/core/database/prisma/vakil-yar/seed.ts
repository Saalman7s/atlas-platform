import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, RoleKey, CaseStatus, CaseType } from '@prisma/vakil-yar-client'

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding vakil-yar database...')

  await db.$executeRawUnsafe(`
    TRUNCATE TABLE
      "ProfileReviewLog",
      "LawyerEducation","LawyerWorkExperience","LawyerCertification",
      "LawyerPublication","LawyerLanguage","LawyerAssociationMembership",
      "LawyerProfile","_LawyerProfileToSpecialty","Specialty",
      "LawReference","ChecklistItem","Letterhead","Transaction","CourtSession","Case",
      "Client","PermissionGrant","PlatformPermissionGrant","PlatformAdmin",
      "Subscription","Membership","User","TenantSettings","Tenant"
    RESTART IDENTITY CASCADE
  `)

  const password = await bcrypt.hash('123456', 10)

  // ── مؤسسه‌ی نمونه (A) ────────────────────────────────────────
  // smsApiKey یک مقدار جانمایی است — provider در dev mode (NODE_ENV=development) واقعاً به آن
  // متصل نمی‌شود، فقط کد OTP را در کنسول لاگ می‌کند (رجوع کنید به lib/sms-service.ts)
  const tenant = await db.tenant.create({
    data: {
      name: 'مؤسسه‌ی حقوقی نمونه',
      slug: 'sample',
      isSolo: false,
      settings: { create: { smsApiKey: 'dev-mode', smsProvider: 'sms-ir' } },
    },
  })

  // ── مؤسسه‌ی دوم (B) — فقط برای تست ایزوله‌بودن داده‌ی چندمستأجری ─────
  const tenantB = await db.tenant.create({
    data: {
      name: 'مؤسسه‌ی حقوقی دیگر',
      slug: 'other',
      isSolo: false,
      settings: { create: { smsApiKey: 'dev-mode', smsProvider: 'sms-ir' } },
    },
  })

  // ── شش ترکیب roleKey × planKey (مؤسسه‌ی A) — طرح چهارم «طلایی» است، نه «حرفه‌ای» ──
  const combos: { mobile: string; fullName: string; roleKey: RoleKey; planKey: string }[] = [
    { mobile: '09120000001', fullName: 'کارآموز پایه', roleKey: RoleKey.TRAINEE, planKey: 'trainee-basic' },
    { mobile: '09120000002', fullName: 'کارآموز طلایی', roleKey: RoleKey.TRAINEE, planKey: 'golden' },
    { mobile: '09120000003', fullName: 'وکیل مستقل پایه', roleKey: RoleKey.INDEPENDENT, planKey: 'independent-basic' },
    { mobile: '09120000004', fullName: 'وکیل مستقل طلایی', roleKey: RoleKey.INDEPENDENT, planKey: 'golden' },
    { mobile: '09120000005', fullName: 'سرپرست پایه', roleKey: RoleKey.SUPERVISOR, planKey: 'supervisor-basic' },
    { mobile: '09120000006', fullName: 'سرپرست طلایی', roleKey: RoleKey.SUPERVISOR, planKey: 'golden' },
  ]

  let supervisorMembershipId = ''
  for (const c of combos) {
    const user = await db.user.create({
      data: { mobile: c.mobile, fullName: c.fullName, passwordHash: password },
    })
    const membership = await db.membership.create({
      data: { userId: user.id, tenantId: tenant.id, roleKey: c.roleKey },
    })
    await db.subscription.create({
      data: { userId: user.id, planKey: c.planKey },
    })
    if (c.mobile === '09120000005') supervisorMembershipId = membership.id
  }

  // ── یک کاربر مؤسسه‌ی B — برای تست دستی ایزوله‌بودن ─────────────
  const userB = await db.user.create({
    data: { mobile: '09129999999', fullName: 'سرپرست مؤسسه‌ی دیگر', passwordHash: password },
  })
  const membershipB = await db.membership.create({
    data: { userId: userB.id, tenantId: tenantB.id, roleKey: RoleKey.SUPERVISOR },
  })
  await db.subscription.create({ data: { userId: userB.id, planKey: 'supervisor-basic' } })

  // ── داده‌ی نمونه در هر دو مؤسسه — برای تست ۳ endpoint چندمستأجری (S1-C) ─
  const clientA = await db.client.create({
    data: { tenantId: tenant.id, fullName: 'موکل نمونه A', mobile: '09121110001' },
  })
  await db.case.create({
    data: {
      tenantId: tenant.id,
      clientId: clientA.id,
      ownerMembershipId: supervisorMembershipId,
      caseNumber: 'A-1404-001',
      caseType: CaseType.CIVIL,
      subject: 'مطالبه وجه — پرونده‌ی نمونه‌ی مؤسسه‌ی A',
      status: CaseStatus.OPEN,
    },
  })
  await db.transaction.create({
    data: { tenantId: tenant.id, membershipId: supervisorMembershipId, type: 'INCOME', amount: 5_000_000, description: 'حق‌الوکاله نمونه' },
  })

  const clientB = await db.client.create({
    data: { tenantId: tenantB.id, fullName: 'موکل نمونه B', mobile: '09122220002' },
  })
  await db.case.create({
    data: {
      tenantId: tenantB.id,
      clientId: clientB.id,
      ownerMembershipId: membershipB.id,
      caseNumber: 'B-1404-001',
      caseType: CaseType.COMMERCIAL,
      subject: 'پرونده‌ی نمونه‌ی مؤسسه‌ی B — نباید از مؤسسه‌ی A قابل مشاهده باشد',
      status: CaseStatus.OPEN,
    },
  })
  await db.transaction.create({
    data: { tenantId: tenantB.id, membershipId: membershipB.id, type: 'INCOME', amount: 1_000_000, description: 'حق‌الوکاله نمونه‌ی B' },
  })

  // ── taxonomy ثابت تخصص‌ها (برای رزومه، S1-E) — دقیقاً از RESUME_SEO.md §اطلاعات پروفایل ──
  await db.specialty.createMany({
    data: [
      { key: 'civil', label: 'حقوقی' },
      { key: 'criminal', label: 'کیفری' },
      { key: 'family', label: 'خانواده' },
      { key: 'real_estate', label: 'ملکی' },
      { key: 'commercial_corporate', label: 'تجاری و شرکت‌ها' },
      { key: 'registration', label: 'ثبتی' },
      { key: 'labor_social_security', label: 'کار و تأمین اجتماعی' },
      { key: 'tax', label: 'مالیاتی' },
      { key: 'check_commercial_instruments', label: 'چک و اسناد تجاری' },
      { key: 'inheritance', label: 'ارث و انحصار وراثت' },
      { key: 'administrative_court', label: 'دیوان عدالت اداری' },
      { key: 'arbitration', label: 'داوری' },
      { key: 'international_immigration', label: 'بین‌الملل و مهاجرت' },
    ],
  })

  // ── مدیر سامانه‌ی اولیه (S1-E) — پلتفرم‌ادمین، مستقل از هر Tenant. رجوع به
  // docs/vakil-yar/features/RESUME_SEO.md (جریان تأیید) و PROJECT_CONTEXT §۹.
  // موبایل/رمز فقط برای dev — در production باید دستی و امن جایگزین شود.
  const superAdminUser = await db.user.create({
    data: { mobile: '09120000000', fullName: 'مدیر سامانه (Super Admin)', passwordHash: password },
  })
  await db.platformAdmin.create({
    data: { userId: superAdminUser.id, role: 'SUPER_ADMIN' },
  })

  console.log('✅ Seed کامل شد — ۶ کاربر مؤسسه‌ی A (roleKey×planKey) + ۱ کاربر مؤسسه‌ی B + ۱ مدیر سامانه (09120000000)، رمز عبور 123456')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
