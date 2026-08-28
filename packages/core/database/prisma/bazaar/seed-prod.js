// Production bootstrap — creates the initial organization ("آتیلیس") and
// SUPER_ADMIN account with a randomly generated password if no SUPER_ADMIN
// exists yet. Idempotent: safe to run on every container start, never
// touches an existing SUPER_ADMIN or resets its password. Runs as plain
// CommonJS (no tsx) since the prod runtime image does not ship a TS toolchain.
const { PrismaClient, Role } = require('@prisma/bazaar-client')
const { PrismaPg } = require('@prisma/adapter-pg')
const bcrypt = require('bcryptjs')
const crypto = require('crypto')

const adapter = new PrismaPg({ connectionString: process.env.BAZAAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

function generatePassword(length = 14) {
  // excludes visually ambiguous chars (I, l, 1, O, 0)
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  let password = ''
  for (let i = 0; i < length; i++) {
    password += charset[crypto.randomInt(charset.length)]
  }
  return password
}

async function main() {
  const existing = await db.user.findFirst({ where: { role: Role.SUPER_ADMIN } })
  if (existing) {
    console.log(`✅ SuperAdmin از قبل موجود است (${existing.email}) — bootstrap نادیده گرفته شد.`)
    return
  }

  const org = await db.organization.upsert({
    where: { slug: 'aatilis' },
    update: {},
    create: { name: 'آتیلیس', slug: 'aatilis' },
  })

  const password = generatePassword()
  const passwordHash = await bcrypt.hash(password, 10)

  await db.user.create({
    data: {
      email: 'admin@bazaar.aatilis.ir',
      name: 'Admin',
      password: passwordHash,
      role: Role.SUPER_ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })

  console.log('')
  console.log('═══════════════════════════════════════════════════')
  console.log('  🔑 SuperAdmin اولیه ساخته شد — این پیام فقط همین یک‌بار نمایش داده می‌شود:')
  console.log('     email: admin@bazaar.aatilis.ir')
  console.log(`     password: ${password}`)
  console.log('  همین حالا این پسورد را در جای امنی ذخیره کنید.')
  console.log('═══════════════════════════════════════════════════')
  console.log('')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
