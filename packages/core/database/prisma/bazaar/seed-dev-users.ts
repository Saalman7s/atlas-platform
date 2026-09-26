/**
 * فیکسچر کاربران dev — bazaar / فاز ۲۴ کارت ۸
 *
 * ⚠️  فقط localhost dev — هرگز روی هیچ سروری اجرا نشود.
 * ⚠️  در هیچ entrypoint ای وصل نیست؛ فقط دستی:
 *       docker exec atlas-bazaar-dev bash -c \
 *         "cd /app/packages/core/database && \
 *          /app/node_modules/.bin/tsx prisma/bazaar/seed-dev-users.ts"
 *
 * idempotent: دو بار اجرا = همان نتیجه، صفر خطا.
 * رمزها در docs/bazaar/DEV_LOGINS.md مستند شده‌اند.
 */

import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Role } from '@prisma/bazaar-client'

const adapter = new PrismaPg({
  connectionString:
    process.env.BAZAAR_DATABASE_URL ??
    'postgresql://atlas:atlas@db:5432/bazaar_db',
})
const db = new PrismaClient({ adapter })

// رمز واحد برای همهٔ حساب‌های dev — در DEV_LOGINS.md مستند است
const DEV_PASSWORD = 'BazaarDev#1405'

async function main() {
  console.log('🔑 فیکسچر کاربران dev (bazaar)...')

  const password = await bcrypt.hash(DEV_PASSWORD, 10)

  // ─── ۱. هر پنج حساب موجود: فقط رمز را ست کن ───────────────────────
  const existingUsers: { email: string; activateAlso?: true }[] = [
    { email: 'saeed@aaween.local' },
    { email: 'faezeh@aaween.local' },
    { email: 'admin@sample.local' },
    { email: 'op-test@bazaar.local' },
    // این حساب غیرفعال بود — isActive هم برمی‌گردد
    { email: 'admin@bazaar.aatilis.ir', activateAlso: true },
  ]

  for (const { email, activateAlso } of existingUsers) {
    const update: { password: string; isActive?: boolean } = { password }
    if (activateAlso) update.isActive = true

    const user = await db.user.findUnique({ where: { email } })
    if (!user) {
      console.warn(`  ⚠️  کاربر یافت نشد: ${email} — رد شد`)
      continue
    }
    await db.user.update({ where: { email }, data: update })
    console.log(`  ✅  ${email}${activateAlso ? ' (isActive → true)' : ''}`)
  }

  // ─── ۲. کاربر تازه: ADMIN در آتیلیس (بدون دفتر) ────────────────────
  // شناسهٔ آتیلیس از psql (راستی‌آزمایی ۱۴۰۵/۰۷/۰۶):
  const ATILIS_ORG_ID = 'abe11c06-8810-49a5-9d5d-c67f387e4bd3'

  // اطمینان از وجود سازمان — اگر شناسه کهنه شده بود خطا می‌دهد
  const org = await db.organization.findUnique({ where: { id: ATILIS_ORG_ID } })
  if (!org) {
    throw new Error(
      `سازمان آتیلیس با شناسهٔ ${ATILIS_ORG_ID} پیدا نشد — ` +
        'شناسه را از psql بگیر و اسکریپت را به‌روز کن.',
    )
  }

  await db.user.upsert({
    where: { email: 'admin-atilis@dev.local' },
    update: { password, isActive: true, role: Role.ADMIN, organizationId: ATILIS_ORG_ID },
    create: {
      email: 'admin-atilis@dev.local',
      name: 'ادمین آتیلیس (dev)',
      password,
      role: Role.ADMIN,
      organizationId: ATILIS_ORG_ID,
      isActive: true,
    },
  })
  console.log('  ✅  admin-atilis@dev.local (ADMIN، آتیلیس) — ساخته/به‌روز شد')

  // ─── ۳. خلاصه ────────────────────────────────────────────────────────
  const count = await db.user.count({ where: { isActive: true } })
  console.log(`\n✅ فیکسچر کامل — ${count} کاربر فعال در پایگاه‌داده`)
  console.log('   رمز همهٔ حساب‌های dev در docs/bazaar/DEV_LOGINS.md است.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
