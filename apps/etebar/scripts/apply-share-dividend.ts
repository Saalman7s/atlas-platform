/**
 * اسکریپت یک‌باره: طبق تصمیم هیئت‌مدیره، سود سهام تمام سهامداران فعلی را به‌صورت
 * دو برابر شدن موجودی سهامشان اعمال می‌کند. برای هر Share با quantity > 0 یک
 * SharePurchase با paymentMethod='DIVIDEND' و توضیح «سود سهام شما تا به امروز» ثبت
 * می‌شود و موجودی سهام دو برابر می‌گردد. Idempotent است — اگر برای یک Share قبلاً
 * رکورد DIVIDEND ثبت شده باشد، آن را دوباره پردازش نمی‌کند.
 *
 * اجرا: cd apps/etebar && npx tsx scripts/apply-share-dividend.ts
 */
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/etebar-client'
import { setShareQuantity } from '../lib/utils/shares'

const adapter = new PrismaPg({ connectionString: process.env.ETEBAR_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🔎 در حال یافتن سهامداران فعلی...')

  const shares = await db.share.findMany({
    where: { quantity: { gt: 0 } },
    include: { purchases: { where: { paymentMethod: 'DIVIDEND' }, take: 1 } },
  })

  const pending = shares.filter((s) => s.purchases.length === 0)
  const alreadyApplied = shares.length - pending.length

  console.log(`👥 ${shares.length} سهامدار یافت شد (${alreadyApplied} قبلاً پردازش شده، ${pending.length} در صف)`)

  let totalSharesAdded = 0

  for (const share of pending) {
    // همون تابع مشترکی که ویرایش دستی مدیر و ورود دسته‌ای سهام هم استفاده می‌کنن — با
    // paymentMethod=DIVIDEND، تا در تاریخچه به‌عنوان «سود سهام شما تا به امروز» دیده بشه
    await db.$transaction((tx) =>
      setShareQuantity(tx, {
        organizationId: share.organizationId,
        personnelId: share.personnelId,
        quantity: share.quantity * 2,
        paymentMethod: 'DIVIDEND',
      }),
    )

    console.log(`  ✓ personnelId=${share.personnelId}: ${share.quantity} → ${share.quantity * 2} سهم`)
    totalSharesAdded += share.quantity
  }

  console.log(`✅ پایان — ${pending.length} سهامدار به‌روزرسانی شد، مجموعاً ${totalSharesAdded} سهم به‌عنوان سود سهام اضافه شد`)
}

main()
  .catch((err) => {
    console.error('❌ خطا:', err)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
