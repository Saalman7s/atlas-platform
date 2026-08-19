import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, RoleKey, Tier } from '@prisma/vakil-yar-client'

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding vakil-yar database...')

  await db.$executeRawUnsafe(`
    TRUNCATE TABLE
      "ProfileReviewLog","LawyerProfile","_LawyerProfileToSpecialty","Specialty",
      "LawReference","ChecklistItem","Letterhead","Transaction","CourtSession","Case",
      "Client","PermissionGrant","Subscription","Membership","User",
      "TenantSettings","Tenant"
    RESTART IDENTITY CASCADE
  `)

  const password = await bcrypt.hash('123456', 10)

  // ── مؤسسه‌ی نمونه ───────────────────────────────────────────
  const tenant = await db.tenant.create({
    data: {
      name: 'مؤسسه‌ی حقوقی نمونه',
      slug: 'sample',
      isSolo: false,
      settings: { create: {} },
    },
  })

  // ── شش ترکیب roleKey × tier ─────────────────────────────────
  const combos: { mobile: string; fullName: string; roleKey: RoleKey; tier: Tier }[] = [
    { mobile: '09120000001', fullName: 'کارآموز پایه', roleKey: RoleKey.TRAINEE, tier: Tier.BASIC },
    { mobile: '09120000002', fullName: 'کارآموز حرفه‌ای', roleKey: RoleKey.TRAINEE, tier: Tier.PRO },
    { mobile: '09120000003', fullName: 'وکیل مستقل پایه', roleKey: RoleKey.INDEPENDENT, tier: Tier.BASIC },
    { mobile: '09120000004', fullName: 'وکیل مستقل حرفه‌ای', roleKey: RoleKey.INDEPENDENT, tier: Tier.PRO },
    { mobile: '09120000005', fullName: 'سرپرست پایه', roleKey: RoleKey.SUPERVISOR, tier: Tier.BASIC },
    { mobile: '09120000006', fullName: 'سرپرست حرفه‌ای', roleKey: RoleKey.SUPERVISOR, tier: Tier.PRO },
  ]

  for (const c of combos) {
    const user = await db.user.create({
      data: { mobile: c.mobile, fullName: c.fullName, passwordHash: password },
    })
    await db.membership.create({
      data: { userId: user.id, tenantId: tenant.id, roleKey: c.roleKey },
    })
    await db.subscription.create({
      data: { userId: user.id, tier: c.tier },
    })
  }

  // ── taxonomy ثابت تخصص‌ها (برای رزومه، S1-E) ──────────────────
  await db.specialty.createMany({
    data: [
      { key: 'family', label: 'حقوق خانواده' },
      { key: 'criminal', label: 'حقوق کیفری' },
      { key: 'commercial', label: 'حقوق تجاری' },
      { key: 'labor', label: 'حقوق کار' },
      { key: 'administrative', label: 'حقوق اداری' },
    ],
  })

  console.log('✅ Seed کامل شد — ۶ کاربر (roleKey×tier) با رمز عبور 123456')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
