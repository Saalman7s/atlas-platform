import bcrypt from 'bcryptjs'
import { PrismaClient, Role } from '@prisma/payroll-client'

const db = new PrismaClient()

async function main() {
  console.log('🌱 Seeding payroll database...')

  const password = await bcrypt.hash('123456', 10)

  await db.user.upsert({
    where: { email: 'admin@payroll.local' },
    update: {},
    create: {
      email: 'admin@payroll.local',
      password,
      name: 'مدیر سیستم',
      role: Role.ADMIN,
      isActive: true,
    },
  })

  console.log('✅ Payroll database seeded.')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
