/**
 * مهاجرت SKUهای قدیمی به معماری فاز ۴ (docs/bazaar/features/suppliers-and-settlement.md بند ۳).
 *
 * تا فاز ۳، SKU یک پیشوند سراسری `BZ-` داشت با شمارندهٔ سراسری. فاز ۴ آن را به
 * پیشوند فارسی per-دسته (`Category.skuPrefix`) با شمارندهٔ per-دسته تغییر داد، ولی
 * کالاهایی که پیش از آن ثبت شده بودند با SKU قدیمی ماندند. نتیجه: روی نصب تعاونی
 * هر ۱۶۸ کالا `BZ-00001…` بودند در حالی که کد جدید `تحریر-00001…` می‌سازد — یعنی دو
 * قالب هم‌زمان در یک فهرست.
 *
 * این اسکریپت فقط **رشتهٔ `sku`** را بازنویسی می‌کند و به `skuSeq` دست نمی‌زند، چون
 * migration فاز ۴ آن ستون را از قبل درست و ترتیبی پر کرده (بررسی شد: روی پروداکشن
 * ۱۶۸ مقدار یکتای ۱ تا ۱۶۸). پس ترتیب و شماره‌گذاری کالاها دقیقاً حفظ می‌شود و فقط
 * پیشوند عوض می‌شود.
 *
 * امن است چون:
 *   • SKU کلید خارجی هیچ جدولی نیست — `InvoiceItem` نام کالا را اسنپ‌شات می‌کند، نه SKU
 *   • فقط ردیف‌هایی که قالبشان با قالب درست فرق دارد به‌روز می‌شوند (idempotent)
 *   • پیش از نوشتن، تصادم یکتایی `@@unique([organizationId, sku])` بررسی می‌شود
 *   • همه‌چیز در یک تراکنش است
 *
 * اجرا:
 *   pnpm --filter @atlas/bazaar migrate:sku            # فقط گزارش، بدون تغییر
 *   pnpm --filter @atlas/bazaar migrate:sku -- --apply # اعمال واقعی
 */
import { db } from './db'

const APPLY = process.argv.includes('--apply')

function buildSku(prefix: string, seq: number): string {
  return `${prefix}-${String(seq).padStart(5, '0')}`
}

async function main() {
  console.log(APPLY ? '⚙️  حالت اعمال واقعی' : '👀 حالت گزارش (بدون تغییر) — برای اعمال: -- --apply')
  console.log('')

  const products = await db.product.findMany({
    select: {
      id: true,
      name: true,
      sku: true,
      skuSeq: true,
      organizationId: true,
      categoryId: true,
      category: { select: { name: true, skuPrefix: true } },
    },
    orderBy: [{ organizationId: 'asc' }, { categoryId: 'asc' }, { skuSeq: 'asc' }],
  })

  // کارت ۲۷: Category.skuPrefix با کارت ۰۱ nullable شد («گروه کددار نیست» ارث می‌برد —
  // کارت ۰۲). این اسکریپت فقط یک‌باره روی دادهٔ امروز اجرا می‌شود و migration کارت ۰۱
  // هیچ UPDATEای روی ردیف موجود نزده، پس امروز هر دسته‌ای skuPrefix دارد؛ این فیلتر فقط
  // برای typecheck لازم است و صفر تغییر رفتار — دسته‌ای که واقعاً null دارد (ارث‌بر،
  // تازه) را رد می‌کند تا buildSku پیشوند جوخوردهٔ نیای بالادست را حدس نزند.
  const withPrefix = products.filter(
    (p): p is typeof p & { category: { name: string; skuPrefix: string } } => p.category.skuPrefix !== null,
  )
  const skippedNoPrefix = products.length - withPrefix.length
  if (skippedNoPrefix > 0) {
    console.log(`⚠️  ${skippedNoPrefix} کالا در دسته‌های بدون پیشوند خودشان — این اسکریپت دست‌نخورده رد می‌کند`)
  }

  const planned = withPrefix
    .map((p) => ({ ...p, newSku: buildSku(p.category.skuPrefix, p.skuSeq) }))
    .filter((p) => p.newSku !== p.sku)

  if (planned.length === 0) {
    console.log(`✅ هیچ تغییری لازم نیست — هر ${products.length} کالا از قبل قالب درست دارند.`)
    return
  }

  // ─── بررسی تصادم پیش از هر نوشتنی ───────────────────────────────────────────
  // دو منبع تصادم: (۱) دو کالا که به یک SKU جدید می‌رسند — یعنی skuSeq تکراری در یک
  // دسته، که نباید باشد ولی چک می‌کنیم؛ (۲) SKU جدید با SKUِ کالایی که قرار نیست
  // عوض شود برخورد کند.
  const untouched = new Set(
    withPrefix.filter((p) => buildSku(p.category.skuPrefix, p.skuSeq) === p.sku).map((p) => `${p.organizationId}|${p.sku}`),
  )
  const seen = new Map<string, string>()
  const collisions: string[] = []

  for (const p of planned) {
    const key = `${p.organizationId}|${p.newSku}`
    if (untouched.has(key)) {
      collisions.push(`«${p.name}» → ${p.newSku} با یک کالای دست‌نخورده تصادم دارد`)
    }
    const prev = seen.get(key)
    if (prev) {
      collisions.push(`«${p.name}» و «${prev}» هر دو به ${p.newSku} می‌رسند (skuSeq تکراری)`)
    }
    seen.set(key, p.name)
  }

  if (collisions.length > 0) {
    console.error('❌ تصادم یکتایی — هیچ تغییری اعمال نشد:')
    for (const c of collisions) console.error('   •', c)
    process.exitCode = 1
    return
  }

  // ─── گزارش ─────────────────────────────────────────────────────────────────
  const byCategory = new Map<string, number>()
  for (const p of planned) {
    byCategory.set(p.category.name, (byCategory.get(p.category.name) ?? 0) + 1)
  }
  console.log(`${planned.length} کالا از ${products.length} تا باید عوض شود:`)
  for (const [cat, n] of byCategory) console.log(`   • ${cat}: ${n} کالا`)
  console.log('')
  console.log('نمونه:')
  for (const p of planned.slice(0, 5)) {
    console.log(`   ${p.sku.padEnd(12)} → ${p.newSku.padEnd(14)} «${p.name.slice(0, 40)}»`)
  }
  if (planned.length > 5) console.log(`   … و ${planned.length - 5} مورد دیگر`)
  console.log('')

  if (!APPLY) {
    console.log('👀 چیزی نوشته نشد. برای اعمال: -- --apply')
    return
  }

  await db.$transaction(async (tx) => {
    for (const p of planned) {
      await tx.product.update({ where: { id: p.id }, data: { sku: p.newSku } })
    }
  })

  console.log(`✅ ${planned.length} SKU به‌روز شد.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
