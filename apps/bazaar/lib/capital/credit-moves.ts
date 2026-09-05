// فاز ۱۷ (سند بخش ۲ و بند ۶-۲): آوردهٔ اعتباری شرکا و قطع‌شدنش با هر پرداخت.
//
// کالا به **اعتبار شرکا** می‌آید، نه با پول آن‌ها. تا وقتی شرکت تسویه نکرده، آن اعتبار
// عملاً موجودی شرکت را تأمین کرده و سهم سرمایه می‌گیرد. لحظه‌ای که پرداخت انجام شود،
// آن تأمین به همان اندازه تمام می‌شود.
//
// ⚠️ اصلاح ۱۴۰۵/۰۶/۱۴ — هیچ شاخهٔ `if` روی «نوع فاکتور» وجود ندارد و نباید اضافه شود:
// **هر** فاکتور تأییدشده به مبلغ کل `CREDIT_OPEN` می‌گیرد و **هر** پرداخت به مبلغ خودش
// `CREDIT_CLOSE`. فاکتوری که همان روز کامل نقد شود، دو حرکت هم‌تاریخ می‌گیرد ⟹ صفر روز
// وزن ⟹ هیچ سهم سرمایه‌ای. فاکتوری که ۴۰٪‌اش سه ماه بماند، دقیقاً برای همان ۴۰٪ و همان
// سه ماه وزن می‌دهد. حالت «نیمه‌نقد نیمه‌اعتباری» بدون هیچ کد اضافه‌ای درست درمی‌آید.
//
// ⚠️ تلهٔ ۶-۲ — پرمخاطره‌ترین باگ خاموش این فاز: اگر `CREDIT_CLOSE` ثبت نشود هیچ خطایی
// رخ نمی‌دهد، فقط شرکا تا ابد برای پولی که هرگز نگذاشته‌اند سهم سرمایه می‌گیرند. به همین
// دلیل باز کردن و بستن اعتبار هر دو در همین یک فایل‌اند و نه در دو route جدا.
//
// ⚠️ فقط `PurchaseInvoice` آوردهٔ اعتباری می‌سازد، **نه `ExpenseDoc`**. این را «برای
// یکدستی» به هزینه‌ها تعمیم نده: آوردهٔ اعتباری به این خاطر سرمایه حساب می‌شود که اعتبار
// شخصی دو شریک **جنس** را آورده؛ یک قبض خدماتِ پرداخت‌نشده چنین چیزی نیست.
//
// ⚠️ افزودهٔ ۱۴۰۵/۰۶/۱۵ (بستن تلهٔ ۶-۲) — `Organization.featureCapital` تعیین می‌کند
// «نبودِ شریک فعال» ساکت است یا خطاست. فروشگاه تک‌مالکی این فلگ را روشن نمی‌کند، پس
// نبود Stakeholder برایش طبیعی و ساکت می‌ماند. سازمانی که این ماژول را روشن کرده
// (یعنی واقعاً شریک دارد) اگر به هر دلیل شریک فعالی نماند — حذف اشتباه، غیرفعال شدن
// هر دو — باید همان لحظه با خطا متوقف شود، نه این‌که فاکتور بی‌صدا بدون آوردهٔ اعتباری
// تأیید شود و ماه‌ها بعد سر بستن دوره کشف شود.
import type { Prisma } from '@prisma/bazaar-client'
import { splitProportional } from '@/lib/money/allocate'

type Tx = Prisma.TransactionClient

/** پرتاب می‌شود وقتی featureCapital روشن است ولی سازمان هیچ شریک فعالی ندارد. */
export class NoActivePartnersError extends Error {
  constructor() {
    super('NO_ACTIVE_PARTNERS')
  }
}

/**
 * شرکای فعال سازمان، با ترتیب **قطعی** (createdAt سپس id).
 *
 * ترتیب قطعی لازم است چون باقی‌ماندهٔ گرد کردن به «اولین بزرگ‌ترین وزن» می‌رود؛ با وزن‌های
 * مساوی (نصف‌نصف) این یعنی همیشه همان شریک، نه شریکی که تصادفاً اول از دیتابیس آمد.
 */
export async function activePartners(tx: Tx, organizationId: string) {
  return tx.stakeholder.findMany({
    where: { organizationId, kind: 'PARTNER', isActive: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, name: true },
  })
}

/**
 * فاکتور خرید تأیید شد ⟹ آوردهٔ اعتباری شرکا به **مبلغ کل فاکتور** باز می‌شود، چون در
 * آن لحظه هنوز هیچ‌چیز پرداخت نشده. بستنش کار `closeCreditForPayment` است.
 *
 * تاریخ = `invoiceDate` نه امروز (تلهٔ ۶-۵): اگر فاکتور با ده روز تأخیر ثبت شود، آن ده
 * روز باید در وزن زمانی شریک بیاید، چون اعتبارش از همان روز درگیر بوده.
 *
 * تقسیم مساوی بین شرکای فعال است — با دو شریک دقیقاً همان «نصف‌نصف» سند، و مبلغ فرد
 * باقی‌مانده‌اش به شریک اول می‌رود تا Σ دقیقاً برابر مبلغ فاکتور بماند.
 *
 * ⚠️ اگر سازمان **هیچ شریک فعالی** ندارد، رفتار به `featureCapital` بستگی دارد:
 *   • خاموش (فروشگاه تک‌مالکی — تعاونی، لوازم‌التحریر نمونه) → هیچ حرکتی ساخته
 *     نمی‌شود و خطا هم داده نمی‌شود. دفتر سرمایه برای این سازمان اصلاً وجود ندارد.
 *   • روشن (سازمانی که واقعاً شریک تعریف می‌کند — آوین) → `NoActivePartnersError`
 *     پرتاب می‌شود. این یعنی نبود شریک فعال یک وضعیت غیرمنتظره است (داده خراب شده یا
 *     پاک شده)، نه حالت عادی، و تأیید فاکتور نباید بی‌صدا ادامه یابد (تلهٔ ۶-۲).
 */
export async function openCreditForInvoice(
  tx: Tx,
  input: {
    organizationId: string
    purchaseInvoiceId: string
    total: number
    invoiceDate: Date
    createdById: string
    featureCapital: boolean
  },
) {
  const partners = await activePartners(tx, input.organizationId)
  if (partners.length === 0) {
    if (input.featureCapital) throw new NoActivePartnersError()
    return []
  }

  const shares = splitProportional(input.total, partners.map(() => 1))

  await tx.capitalMove.createMany({
    data: partners.map((partner, i) => ({
      organizationId: input.organizationId,
      stakeholderId: partner.id,
      kind: 'CREDIT_OPEN' as const,
      amount: shares[i]!,
      occurredAt: input.invoiceDate,
      purchaseInvoiceId: input.purchaseInvoiceId,
      note: null,
      createdById: input.createdById,
    })),
  })

  return shares
}

/**
 * پرداختی بابت یک فاکتور اعتباری ⟹ آوردهٔ اعتباری به همان نسبت **قطع** می‌شود.
 *
 * ⚠️ تقسیم به نسبت «ماندهٔ باز هر شریک روی همین فاکتور» است، نه دوباره نصف‌نصف بین شرکای
 * امروز. دو دلیل: تسویهٔ قسطی نباید سهم کسی را منفی کند، و اگر ترکیب شرکا بعد از فاکتور
 * عوض شده باشد، بستن باید همان کسانی را ببندد که باز کرده بودند.
 *
 * باید داخل همان `$transaction` پرداخت صدا زده شود (تلهٔ ۶-۱).
 */
export async function closeCreditForPayment(
  tx: Tx,
  input: {
    organizationId: string
    purchaseInvoiceId: string
    paymentOutId: string
    amount: number
    paidAt: Date
    createdById: string
  },
) {
  const moves = await tx.capitalMove.findMany({
    where: {
      organizationId: input.organizationId,
      purchaseInvoiceId: input.purchaseInvoiceId,
      kind: { in: ['CREDIT_OPEN', 'CREDIT_CLOSE'] },
    },
    orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
    select: { stakeholderId: true, amount: true },
  })
  if (moves.length === 0) return []

  // ماندهٔ باز هر شریک = Σ(CREDIT_OPEN مثبت) + Σ(CREDIT_CLOSE منفی). ترتیب کلید‌های Map
  // همان ترتیب اولین برخورد است، و چون کوئری بالا مرتب است، قطعی می‌ماند.
  const openByStakeholder = new Map<string, number>()
  for (const move of moves) {
    openByStakeholder.set(move.stakeholderId, (openByStakeholder.get(move.stakeholderId) ?? 0) + move.amount)
  }

  const entries = Array.from(openByStakeholder.entries()).filter(([, remaining]) => remaining > 0)
  if (entries.length === 0) return []

  const totalOpen = entries.reduce((sum, [, remaining]) => sum + remaining, 0)
  // بیش از ماندهٔ باز بسته نمی‌شود. حالت عادی نیست (route جلوی پرداخت بیش از مبلغ فاکتور
  // را می‌گیرد)، ولی اگر بشود، آوردهٔ منفیِ ساختگی از یک پرداخت اضافه بدتر است.
  const closeAmount = Math.min(input.amount, totalOpen)
  const shares = splitProportional(-closeAmount, entries.map(([, remaining]) => remaining))

  const data = entries
    .map(([stakeholderId], i) => ({
      organizationId: input.organizationId,
      stakeholderId,
      kind: 'CREDIT_CLOSE' as const,
      amount: shares[i]!,
      occurredAt: input.paidAt,
      purchaseInvoiceId: input.purchaseInvoiceId,
      paymentOutId: input.paymentOutId,
      createdById: input.createdById,
    }))
    .filter((row) => row.amount !== 0)

  if (data.length > 0) await tx.capitalMove.createMany({ data })
  return data
}
