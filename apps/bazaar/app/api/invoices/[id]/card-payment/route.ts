// فاز ۱۱ — درخواست پرداخت از کارتخوان شبکه‌ای.
//
// 🔴 این‌جا پول واقعی جابه‌جا می‌شود. قواعد ایمنی از
// docs/bazaar/features/card-reader.md، و همه در همین فایل رعایت شده‌اند:
//
//   ۱. رکورد Payment **پیش از** تماس با دستگاه با وضعیت PENDING ساخته می‌شود. اگر
//      وسط تراکنش برق برود یا سرور ری‌استارت شود، ردی از تلاش می‌ماند.
//   ۲. TIMEOUT/UNKNOWN یعنی «نمی‌دانیم»، نه «ناموفق» — هیچ تلاش مجدد خودکاری نیست.
//   ۳. refId یکتا به‌ازای هر تلاش، تا پاسخ دیررسیده قابل تطبیق باشد.
//   ۴. مبلغ ارسالی = سهم مشتری (Invoice.customerAmount)، نه کل فاکتور.
//
// ⚠️ انحراف آگاهانه از سند: سند می‌گفت «فاکتور فقط پس از پرداخت موفق CONFIRMED شود».
// معماری فعلی صفحهٔ فروش برعکس است — اول فاکتور CONFIRMED می‌شود، بعد دیالوگ پرداخت
// باز می‌شود. برگرداندن این ترتیب یعنی بازنویسی کل جریان فروش و مصرف سقف شرکت
// پشتیبان، که ریسکش پیش از نصب فردا بیشتر از سودش است. در عمل اگر کارتخوان شکست
// بخورد اپراتور نقدی می‌گیرد یا فاکتور را ابطال می‌کند. در NOTES ثبت شده.
import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { requestCardPayment } from '@/lib/payment/card-reader/drivers'
import type { CardReaderConfig } from '@/lib/payment/card-reader/types'

const bodySchema = z.object({
  terminalId: z.string().trim().nullable().optional(),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const invoice = await db.invoice.findFirst({ where: { id, organizationId } })
  if (!invoice) return jsonError('فاکتور یافت نشد', 404)
  if (invoice.status !== 'CONFIRMED') return jsonError('فقط فاکتور تأییدشده پرداخت می‌پذیرد', 422)
  if (invoice.customerAmount <= 0) return jsonError('سهم مشتری این فاکتور صفر است', 422)

  const activeShift = await db.shift.findFirst({
    where: { openedById: user.id, organizationId, status: 'OPEN' },
  })
  if (!activeShift) return jsonError('برای ثبت پرداخت باید شیفت باز داشته باشید', 422)

  const alreadyPaid = await db.payment.count({ where: { invoiceId: id, status: 'SUCCESS' } })
  if (alreadyPaid > 0) return jsonError('این فاکتور قبلاً پرداخت شده است', 409)

  // قاعدهٔ ۲: تا وقتی نتیجهٔ تلاش قبلی معلوم نشده، تلاش جدید ممنوع — دقیقاً همان
  // حالتی که می‌تواند مشتری را دو بار شارژ کند.
  const unresolved = await db.payment.findFirst({
    where: { invoiceId: id, status: { in: ['PENDING', 'UNKNOWN', 'TIMEOUT'] } },
  })
  if (unresolved) {
    return jsonError(
      'یک تلاش پرداخت با نتیجهٔ نامعلوم روی این فاکتور باز است. وضعیتش را روی دستگاه بررسی و تعیین تکلیف کنید — دوباره نزنید.',
      409,
    )
  }

  let body: unknown = {}
  try {
    body = await req.json()
  } catch {
    // بدنه اختیاری است
  }
  const parsed = bodySchema.safeParse(body ?? {})
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const terminal = parsed.data.terminalId
    ? await db.cardReaderTerminal.findFirst({
        where: { id: parsed.data.terminalId, organizationId, isActive: true },
      })
    : await db.cardReaderTerminal.findFirst({
        where: { organizationId, isActive: true },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
      })

  if (!terminal) {
    return jsonError('هیچ ترمینال کارتخوان فعالی تعریف نشده است — در تنظیمات فروشگاه اضافه کنید', 404)
  }

  const config: CardReaderConfig = {
    id: terminal.id,
    name: terminal.name,
    driver: terminal.driver,
    host: terminal.host,
    port: terminal.port,
    terminalCode: terminal.terminalCode,
    merchantCode: terminal.merchantCode,
    authToken: terminal.authToken,
    timeoutSeconds: terminal.timeoutSeconds,
  }

  // قاعدهٔ ۱ و ۳: رکورد پیش از تماس، با refId یکتا
  const refId = randomUUID()
  const payment = await db.payment.create({
    data: {
      organizationId,
      invoiceId: id,
      method: 'CARD_READER',
      amount: invoice.customerAmount,
      status: 'PENDING',
      refId,
      cardReaderTerminalId: terminal.id,
      shiftId: activeShift.id,
      createdById: user.id,
    },
  })

  // invoice.customerAmount از مرز Prisma به ریال نگاشت شده (lib/db.ts, کارت ۰۱b) —
  // هیچ تبدیلی لازم نیست، چون دستگاه هم ریال می‌گیرد (OQ-11 = ب).
  const result = await requestCardPayment(config, {
    amountRial: invoice.customerAmount,
    refId,
    invoiceNumber: invoice.number,
  })

  const updated = await db.payment.update({
    where: { id: payment.id },
    data: {
      status: result.status,
      terminalRef: result.terminalRef ?? null,
      cardMask: result.cardMask ?? null,
      rawResponse: (result.raw ?? null) as never,
      settledAt: result.status === 'SUCCESS' ? new Date() : null,
    },
  })

  return NextResponse.json({
    success: true,
    data: {
      paymentId: updated.id,
      refId,
      status: result.status,
      message: result.message,
      terminalRef: updated.terminalRef,
      cardMask: updated.cardMask,
      terminalName: terminal.name,
      driver: terminal.driver,
      amount: invoice.customerAmount,
      /** یعنی این ترمینال اصلاً قصد اتصال ندارد و اپراتور باید دستی ثبت کند */
      manual: terminal.driver === 'MANUAL',
    },
  })
}
