import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Role } from '@prisma/payroll-client'

const adapter = new PrismaPg({ connectionString: process.env.PAYROLL_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding payroll database...')

  // پسورد قوی برای production
  const password = await bcrypt.hash('ParsHoonam@2025!Secure', 10)

  // مدیر اول: aatilis
  await db.user.upsert({
    where: { email: 'aatilis@pars-hoonam.ir' },
    update: {},
    create: {
      email: 'aatilis@pars-hoonam.ir',
      password,
      name: 'مدیر سیستم - آتیلیس',
      role: Role.ADMIN,
      isActive: true,
    },
  })

  // مدیر دوم: zeynab.esfezari
  await db.user.upsert({
    where: { email: 'zeynab.esfezari@pars-hoonam.ir' },
    update: {},
    create: {
      email: 'zeynab.esfezari@pars-hoonam.ir',
      password,
      name: 'زینب اسفزاری',
      role: Role.ADMIN,
      isActive: true,
    },
  })

  console.log('✅ Payroll database seeded.')
  console.log('👤 Users created: aatilis, zeynab.esfezari')
  console.log('🔐 Default password: ParsHoonam@2025!Secure')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
