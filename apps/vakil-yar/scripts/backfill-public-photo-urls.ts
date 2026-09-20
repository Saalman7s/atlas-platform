// یک‌بار مصرف (idempotent) — LawyerProfile.photoUrlهای موجود که هنوز به مسیر خصوصی
// قدیمی /api/files/lawyer-photos/... اشاره می‌کنند را به مسیر عمومی جدید
// /api/public/files/lawyer-photos/... مهاجرت می‌دهد. رجوع به گزارش امنیتی:
// این باکت public شد (app/api/public/files/[...path]/route.ts) چون قبلاً هیچ
// بازدیدکننده‌ی ناشناسی عکس رزومه را نمی‌دید؛ آپلودهای جدید مستقیم آدرس درست را
// می‌گیرند (app/api/upload/route.ts)، ولی رکوردهای قدیمی دیتابیس باید دستی اصلاح شوند.
//
// proxy.ts هم یک ریدایرکت دائمی از مسیر قدیمی به جدید دارد (شبکه‌ی ایمنی برای لینک‌های
// کش‌شده/ایندکس‌شده‌ی خارجی) — این اسکریپت اضافه بر آن است، نه جایگزینش: ریدایرکت یک
// round-trip اضافه به هر بار بارگذاری تصویر تحمیل می‌کند که برای رزومه‌ی عمومی/سئو
// بهتر است نباشد.
//
// اجرا:
//   pnpm --filter @atlas/vakil-yar migrate:public-photo-urls
// یا مستقیم:
//   VAKIL_YAR_DATABASE_URL=... tsx apps/vakil-yar/scripts/backfill-public-photo-urls.ts
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/vakil-yar-client'

const OLD_PREFIX = '/api/files/lawyer-photos/'
const NEW_PREFIX = '/api/public/files/lawyer-photos/'

async function main() {
  const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })
  const db = new PrismaClient({ adapter })

  try {
    const stale = await db.lawyerProfile.findMany({
      where: { photoUrl: { startsWith: OLD_PREFIX } },
      select: { id: true, photoUrl: true },
    })

    if (stale.length === 0) {
      console.log('چیزی برای مهاجرت نبود — همه‌ی photoUrlها از قبل به‌روزند.')
      return
    }

    for (const profile of stale) {
      const newUrl = NEW_PREFIX + profile.photoUrl!.slice(OLD_PREFIX.length)
      await db.lawyerProfile.update({ where: { id: profile.id }, data: { photoUrl: newUrl } })
    }

    console.log(`✅ ${stale.length} پروفایل مهاجرت شد (${OLD_PREFIX} → ${NEW_PREFIX}).`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
