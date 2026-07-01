import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/ai-print-client'

const db = new PrismaClient()

async function main() {
  console.log('🌱 Seeding ai-print database...')
  const password = await bcrypt.hash('xyuntkCz2VkumHI2Tdiw', 10)

  await db.user.upsert({
    where: { phone: '09154290363' },
    update: { password, name: 'Saeed', role: 'SUPER_ADMIN', isActive: true },
    create: {
      phone: '09154290363',
      name: 'Saeed',
      role: 'SUPER_ADMIN',
      password,
      isActive: true,
    },
  })

  console.log('✅ AI-Print seed complete!')
  console.log('   🔑 Phone: 09154290363 / xyuntkCz2VkumHI2Tdiw')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
