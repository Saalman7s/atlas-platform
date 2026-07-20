import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Role, Module, VenueType } from '@prisma/mizban-client'

const adapter = new PrismaPg({ connectionString: process.env.MIZBAN_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding mizban database...')

  await db.$executeRawUnsafe(`
    TRUNCATE TABLE
      "DepositItem","Deposit","EntryLog","Card","Person","Group","Event",
      "User","TenantSettings","Tenant"
    RESTART IDENTITY CASCADE
  `)

  const password = await bcrypt.hash('123456', 10)

  // ── SuperAdmin (tenantId = null) ───────────────────────────
  await db.user.create({
    data: {
      fullName: 'مدیر کل سامانه',
      username: 'superadmin',
      passwordHash: password,
      role: Role.SUPERADMIN,
      tenantId: null,
    },
  })

  // ── نمونه‌ی مستأجر ──────────────────────────────────────────
  const tenant = await db.tenant.create({
    data: {
      name: 'مسجد نمونه',
      slug: 'sample',
      venueType: VenueType.MOSQUE,
      city: 'مشهد',
      settings: {
        create: {
          venueName: 'مسجد نمونه',
          defaultCardStart: 100,
          defaultCardCount: 500,
          enableDeposits: true,
          enableCharity: false,
          requireMobile: true,
          enableCameraScan: false,
        },
      },
    },
  })

  await db.user.createMany({
    data: [
      { fullName: 'مدیر مجموعه', username: 'admin', passwordHash: password, role: Role.ADMIN, tenantId: tenant.id },
      { fullName: 'اپراتور پذیرش', username: 'reception', passwordHash: password, role: Role.OPERATOR, modules: [Module.RECEPTION], tenantId: tenant.id },
      { fullName: 'اپراتور تردد', username: 'gate', passwordHash: password, role: Role.OPERATOR, modules: [Module.GATE], tenantId: tenant.id },
      { fullName: 'اپراتور امانات', username: 'deposit', passwordHash: password, role: Role.OPERATOR, modules: [Module.DEPOSIT], tenantId: tenant.id },
      { fullName: 'اپراتور چندماژولی', username: 'operator', passwordHash: password, role: Role.OPERATOR, modules: [Module.RECEPTION, Module.GATE], tenantId: tenant.id },
    ],
  })

  console.log('✅ Seed complete!')
  console.log('')
  console.log('   🔑 superadmin / 123456  (فرا-سازمانی)')
  console.log('   🔑 admin / 123456       (مسجد نمونه)')
  console.log('   🔑 reception / 123456   (اپراتور پذیرش)')
  console.log('   🔑 gate / 123456        (اپراتور تردد)')
  console.log('   🔑 deposit / 123456     (اپراتور امانات)')
  console.log('   🔑 operator / 123456    (اپراتور پذیرش + تردد)')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
