import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/aatilis-client'

const adapter = new PrismaPg({ connectionString: process.env.AATILIS_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding aatilis database...')
  const password = await bcrypt.hash('xyuntkCz2VkumHI2Tdiw', 10)

  await db.user.upsert({
    where: { email: 'admin@aatilis.ir' },
    update: { password, name: 'Admin', role: 'ADMIN', isActive: true },
    create: {
      email: 'admin@aatilis.ir',
      name: 'Admin',
      role: 'ADMIN',
      password,
      isActive: true,
    },
  })

  console.log('✅ Aatilis seed complete!')
  console.log('   🔑 Email: admin@aatilis.ir / xyuntkCz2VkumHI2Tdiw')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
