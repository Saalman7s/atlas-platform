// Production bootstrap — creates the initial SUPERADMIN account (username
// "admin") with a randomly generated password if no SUPERADMIN exists yet.
// Idempotent: safe to run on every container start, never touches an
// existing SUPERADMIN or resets its password. Runs as plain CommonJS
// (no tsx) since the prod runtime image does not ship a TS toolchain.
const { PrismaClient, Role } = require('@prisma/mizban-client')
const { PrismaPg } = require('@prisma/adapter-pg')
const bcrypt = require('bcryptjs')
const crypto = require('crypto')

const adapter = new PrismaPg({ connectionString: process.env.MIZBAN_DATABASE_URL })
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
  const existing = await db.user.findFirst({ where: { role: Role.SUPERADMIN } })
  if (existing) {
    console.log(`✅ SuperAdmin از قبل موجود است (${existing.username}) — bootstrap نادیده گرفته شد.`)
    return
  }

  const password = generatePassword()
  const passwordHash = await bcrypt.hash(password, 10)

  await db.user.create({
    data: {
      fullName: 'مدیر کل سامانه',
      username: 'admin',
      passwordHash,
      role: Role.SUPERADMIN,
      tenantId: null,
    },
  })

  console.log('')
  console.log('═══════════════════════════════════════════════════')
  console.log('  🔑 SuperAdmin اولیه ساخته شد — این پیام فقط همین یک‌بار نمایش داده می‌شود:')
  console.log('     username: admin')
  console.log(`     password: ${password}`)
  console.log('  همین حالا این پسورد را در جای امنی ذخیره کنید.')
  console.log('═══════════════════════════════════════════════════')
  console.log('')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
