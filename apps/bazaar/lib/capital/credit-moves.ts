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
//
// ⚠️ افزودهٔ ۱۴۰۵/۰۶/۱۵ (تصمیم سعید — بستن مسئلهٔ «۱۳ حرکت برای دو فاکتور نقدی») —
// پرداخت روی **پیش‌نویس** حالا مجازست، ولی هیچ `CapitalMove`ای همان لحظه ساخته
// نمی‌شود (تلهٔ ۱ زیر). `openCreditForInvoice` سر تأیید یک‌جا هم `CONTRIBUTION`های آن
// پرداخت‌های پیش‌نویسی را می‌سازد و هم `CREDIT_OPEN` را فقط برای ماندهٔ واقعاً
// پرداخت‌نشده باز می‌کند — نه کل مبلغ فاکتور. فاکتوری که پیش از تأیید کامل نقد شده
// (نقد شرکت یا نقد سرمایه‌گذار) دیگر هیچ `CREDIT_OPEN`/`CREDIT_CLOSE` جفتی نمی‌سازد.
//
// 🔴 تلهٔ ۱ (سند بند ۶-۱، تعمیم‌یافته): حرکت سرمایه فقط سر **تأیید** ساخته می‌شود، نه سر
// ثبت پرداخت روی پیش‌نویس. پیش‌نویس قابل ویرایش/حذف است؛ اگر `CONTRIBUTION` زودتر
// ساخته می‌شد، حذف یا کم‌کردن مبلغ پیش‌نویس یک حرکت یتیم در دفتر جا می‌گذاشت که مانده
// را غلط می‌کرد. به همین دلیل مسیر پرداخت (`payments-out/route.ts`) برای فاکتور
// DRAFT فقط خودِ `PaymentOut` را ثبت می‌کند و این فایل اصلاً صدا زده نمی‌شود.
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

/** یک پرداخت که پیش از تأیید فاکتور (روی پیش‌نویس) ثبت شده — هنوز هیچ CapitalMove ندارد. */
export interface PrePayment {
  id: string
  amount: number
  paidAt: Date
  paidByStakeholderId: string | null
}

/**
 * فاکتور خرید تأیید شد ⟹ دفتر سرمایه یک‌جا با واقعیت پرداخت‌ها تطبیق داده می‌شود:
 *
 *   ۱. هر `prePayment` که `paidByStakeholderId` دارد ⟹ `CONTRIBUTION` به همان مبلغ،
 *      تاریخ = `paidAt` خودش (تلهٔ ۶-۵ — نه تاریخ تأیید).
 *   ۲. `ماندهٔ باز = total − Σ prePayments.amount`.
 *   ۳. اگر مانده > ۰: `CREDIT_OPEN` فقط به همان **مانده** بین شرکای فعال، تاریخ
 *      `invoiceDate`. اگر مانده ≤ ۰ (فاکتور پیش از تأیید کامل تسویه شده)، هیچ
 *      `CREDIT_OPEN`ای ساخته نمی‌شود — چیزی برای تأمین اعتباری باقی نمانده.
 *
 * نتیجه: فاکتور نقدی که همان روز کامل تسویه شده (یا حتی پیش از تأیید) دیگر جفت
 * CREDIT_OPEN/CREDIT_CLOSE هم‌تاریخ نمی‌سازد — قبلاً این جفت‌ها می‌ساختند و مانده‌ها را
 * درست ولی دفتر را برای ممیزی شلوغ می‌کردند (سند بند ۲-۱).
 *
 * بستن اعتبارِ باقی‌مانده پس از تأیید همچنان کار `closeCreditForPayment` است — این تابع
 * فقط لحظهٔ تأیید را مدل می‌کند.
 *
 * ⚠️ اگر مانده > ۰ ولی سازمان **هیچ شریک فعالی** ندارد، رفتار به `featureCapital` بستگی
 * دارد:
 *   • خاموش (فروشگاه تک‌مالکی) → هیچ حرکتی ساخته نمی‌شود و خطا هم داده نمی‌شود.
 *   • روشن (سازمانی که واقعاً شریک تعریف می‌کند) → `NoActivePartnersError` پرتاب
 *     می‌شود (تلهٔ ۶-۲).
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
    prePayments: PrePayment[]
  },
) {
  const contributions = input.prePayments.filter((p) => p.paidByStakeholderId)
  if (contributions.length > 0) {
    await tx.capitalMove.createMany({
      data: contributions.map((p) => ({
        organizationId: input.organizationId,
        stakeholderId: p.paidByStakeholderId!,
        kind: 'CONTRIBUTION' as const,
        amount: p.amount,
        occurredAt: p.paidAt,
        purchaseInvoiceId: input.purchaseInvoiceId,
        paymentOutId: p.id,
        createdById: input.createdById,
      })),
    })
  }

  const alreadyPaid = input.prePayments.reduce((sum, p) => sum + p.amount, 0)
  const remaining = input.total - alreadyPaid
  if (remaining <= 0) return { contributions, creditOpen: [] as number[] }

  const partners = await activePartners(tx, input.organizationId)
  if (partners.length === 0) {
    if (input.featureCapital) throw new NoActivePartnersError()
    return { contributions, creditOpen: [] as number[] }
  }

  const shares = splitProportional(remaining, partners.map(() => 1))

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

  return { contributions, creditOpen: shares }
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
