// ساخت یک مدیر سامانه‌ی واقعی روی محیط تولید.
//
// چرا جدا از seed.ts: `seed.ts` شش کاربر توسعه با رمز `123456` می‌سازد و اجرایش روی
// تولید خط قرمز است (docs/vakil-yar/deployment/PVE1_DEPLOY.md §۴-۳). این اسکریپت فقط
// یک `PlatformAdmin` می‌سازد، هیچ داده‌ی نمونه‌ای نمی‌سازد، و رمز را از محیط می‌گیرد
// نه از کد.
//
// چرا .mjs و نه .ts: ایمیج تولیدی `tsx`/`ts-node` ندارد (فقط runtime اپ داخلش است)،
// پس یک فایل TypeScript اصلاً قابل اجرا نیست. با node خالی اجرا می‌شود.
//
// اجرا روی سرور:
//   docker exec -e ADMIN_MOBILE=09xxxxxxxxx -e ADMIN_PASSWORD='...' -e ADMIN_NAME='...' \
//     vakalatkhaneh-app node prisma/vakil-yar/create-platform-admin.mjs
//
// idempotent است: اگر کاربری با همین موبایل باشد، رمز و نقشش به‌روز می‌شود.
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/vakil-yar-client'

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  const mobile = process.env.ADMIN_MOBILE
  const password = process.env.ADMIN_PASSWORD
  const fullName = process.env.ADMIN_NAME || 'مدیر سامانه'

  if (!mobile || !/^09\d{9}$/.test(mobile)) {
    throw new Error('ADMIN_MOBILE لازم است و باید ۱۱ رقمی و با 09 شروع شود.')
  }
  if (!password || password.length < 8) {
    throw new Error('ADMIN_PASSWORD لازم است و باید حداقل ۸ کاراکتر باشد.')
  }
  if (password === '123456') {
    throw new Error('رمز توسعه روی تولید مجاز نیست.')
  }

  const passwordHash = await bcrypt.hash(password, 10)

  const user = await db.user.upsert({
    where: { mobile },
    update: { passwordHash, fullName, active: true },
    create: { mobile, fullName, passwordHash, active: true },
  })

  const existing = await db.platformAdmin.findUnique({ where: { userId: user.id } })
  if (existing) {
    await db.platformAdmin.update({ where: { userId: user.id }, data: { role: 'SUPER_ADMIN' } })
  } else {
    await db.platformAdmin.create({ data: { userId: user.id, role: 'SUPER_ADMIN' } })
  }

  console.log(`✅ مدیر سامانه آماده است — ${mobile} (${fullName})، نقش SUPER_ADMIN`)
}

main()
  .catch((e) => {
    console.error('❌', e.message)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
