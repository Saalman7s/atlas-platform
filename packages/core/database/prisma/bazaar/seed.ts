import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Role } from '@prisma/bazaar-client'

const adapter = new PrismaPg({ connectionString: process.env.BAZAAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding bazaar database...')

  const tempPassword = 'CHANGE-ME-bazaar-init'
  const password = await bcrypt.hash(tempPassword, 10)

  const org = await db.organization.upsert({
    where: { slug: 'aatilis' },
    update: { name: 'آتیلیس' },
    create: { name: 'آتیلیس', slug: 'aatilis' },
  })

  await db.user.upsert({
    where: { email: 'admin@bazaar.aatilis.ir' },
    update: { password, name: 'Admin', role: Role.SUPER_ADMIN, organizationId: org.id, isActive: true },
    create: {
      email: 'admin@bazaar.aatilis.ir',
      name: 'Admin',
      password,
      role: Role.SUPER_ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })

  console.log('✅ Seed کامل شد — سازمان «آتیلیس» + کاربر ادمین admin@bazaar.aatilis.ir')
  console.log(`   🔑 رمز موقت: ${tempPassword} — باید قبل از استفادهٔ واقعی عوض شود`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
