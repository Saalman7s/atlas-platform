// Production utility — resets the password of an existing SUPERADMIN account
// to a new randomly generated password and prints it once. Does not create
// a new user; the target username must already exist and have role SUPERADMIN.
// Usage: node ./prisma/mizban/reset-superadmin-password.js [username=admin]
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
  const username = process.argv[2] || 'admin'
  const user = await db.user.findUnique({ where: { username } })

  if (!user || user.role !== Role.SUPERADMIN) {
    console.error(`❌ کاربر SUPERADMIN با username='${username}' پیدا نشد.`)
    process.exit(1)
  }

  const password = generatePassword()
  const passwordHash = await bcrypt.hash(password, 10)
  await db.user.update({ where: { id: user.id }, data: { passwordHash } })

  console.log('')
  console.log('═══════════════════════════════════════════════════')
  console.log('  🔑 پسورد SuperAdmin ریست شد — این پیام فقط همین یک‌بار نمایش داده می‌شود:')
  console.log(`     username: ${username}`)
  console.log(`     password: ${password}`)
  console.log('  همین حالا این پسورد را در جای امنی ذخیره کنید.')
  console.log('═══════════════════════════════════════════════════')
  console.log('')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => db.$disconnect())
