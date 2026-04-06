import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/ai-print-client'

const db = new PrismaClient()

async function main() {
  console.log('🌱 Seeding ai-print database...')
  const password = await bcrypt.hash('123456', 10)

  await db.user.upsert({
    where: { phone: '09000000000' },
    update: {},
    create: {
      phone: '09000000000',
      name: 'Admin',
      role: 'SUPER_ADMIN',
      password,
      isActive: true,
    },
  })

  console.log('✅ AI-Print seed complete!')
  console.log('   🔑 Phone: 09000000000 / 123456')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
