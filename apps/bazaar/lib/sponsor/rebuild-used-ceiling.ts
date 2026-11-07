/**
 * بازسازی SponsorBeneficiary.usedCeiling از منبع حقیقت (بند ب-۳ فاز ۳): مجموع
 * Invoice.eligibleAmount فاکتورهای CONFIRMED همان شخص. usedCeiling یک کش بازساختنی است —
 * اگر فاکتوری لغو/ویرایش شد و مسیر عادی (releaseSponsorSplit) به هر دلیل صدا زده نشد،
 * این اسکریپت وضعیت را از نو حساب می‌کند.
 *
 * ⚠️ توجه: منبع حقیقت eligibleAmount است، نه sponsorAmount — چون سهم شرکت با ضرب درصد
 * (companyPercent) گرد می‌شود و برای بازسازی سقف قابل‌برگشت دقیق نیست؛ eligibleAmount
 * همان مبلغی است که واقعاً از سقف کم شده. با اعداد راستی‌آزمایی‌شدهٔ سند تطبیق دارد:
 * ردیف سوم جدول ب-۲، «سقف مصرف‌شدهٔ قبلی» ۲٬۰۰۰٬۰۰۰ دقیقاً eligibleAmount فاکتور قبلی است،
 * نه ۴۰٪ آن.
 *
 * اجرا: `pnpm --filter @atlas/bazaar rebuild:sponsor-ceiling`
 */
import { db } from '../db'
import { sumRial } from '../money/decimal'

async function main() {
  const beneficiaries = await db.sponsorBeneficiary.findMany({ select: { id: true, usedCeiling: true } })

  let changed = 0
  for (const beneficiary of beneficiaries) {
    const agg = await db.invoice.aggregate({
      where: { beneficiaryId: beneficiary.id, status: 'CONFIRMED' },
      _sum: { eligibleAmount: true },
    })
    const correct = sumRial(agg._sum.eligibleAmount)
    if (correct !== beneficiary.usedCeiling) {
      await db.sponsorBeneficiary.update({ where: { id: beneficiary.id }, data: { usedCeiling: correct } })
      changed += 1
      console.log(`اصلاح شد: ${beneficiary.id} از ${beneficiary.usedCeiling} به ${correct}`)
    }
  }

  console.log(`پایان — ${beneficiaries.length} نفر بررسی شد، ${changed} مورد اصلاح شد.`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
