// Source: apps/etebar/app/api/upload/route.ts:14-60 (`formData()` + `File` + size guard) +
// apps/etebar/app/api/suppliers/route.ts:1-30 (zod body validation shape). Dropped
// `@/lib/api-helpers` and `BUCKETS` — neither exists in this app; errors are plain
// `NextResponse.json({ error }, { status })` and uploads go through card 6's `putSignature`/
// `putPhoto` (`@/lib/server/upload`), never the raw S3 client directly.
//
// POST only — the distribution list (`app/dashboard/distribution/page.tsx`) reads straight off
// `db` in its server component, the same way card 8's `app/dashboard/waybills/page.tsx` does; a
// GET here would be a second, unused way to fetch the same rows.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { putSignature, putPhoto } from '@/lib/server/upload'
import { logActivity } from '@/lib/server/activity-log'
import { sendSms } from '@/lib/server/sms'
import { resolveDistributionViewer } from '@/app/dashboard/distribution/_lib/distribution-access'
import { deliveryFormSchema, DELIVERY_ALLOWED_KEYS } from '@/app/dashboard/distribution/_components/delivery-schema'

const MAX_PHOTO_SIZE = 10 * 1024 * 1024 // 10MB، همان سقف apps/etebar/app/api/upload/route.ts

function optionalString(formData: FormData, key: string): string | undefined {
  const value = formData.get(key)
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

export async function POST(req: NextRequest) {
  const viewerResult = await resolveDistributionViewer()
  if ('denied' in viewerResult) {
    if (viewerResult.denied === 401) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
    }
    if (viewerResult.denied === 'NO_BRANCH') {
      return NextResponse.json({ error: 'کاربر به شعبه‌ای متصل نیست' }, { status: 400 })
    }
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
  }
  const viewer = viewerResult.viewer

  const formData = await req.formData().catch(() => null)
  if (!formData) return NextResponse.json({ error: 'بدنه‌ی درخواست نامعتبر است' }, { status: 400 })

  // 🔴 هیچ کلیدی خارج از whitelist — یعنی هیچ تلاشی برای ارسال مثلاً `collectedAmount` یا
  // فیلدهای دیگر بارنامه از همین جا رد می‌شود، پیش از آن‌که zod حتی اجرا شود.
  for (const key of formData.keys()) {
    if (!DELIVERY_ALLOWED_KEYS.has(key)) {
      return NextResponse.json({ error: `فیلد غیرمجاز: ${key}` }, { status: 400 })
    }
  }

  const parsed = deliveryFormSchema.safeParse({
    waybillId: optionalString(formData, 'waybillId'),
    clientUuid: optionalString(formData, 'clientUuid'),
    receiverName: optionalString(formData, 'receiverName'),
    receiverNationalCode: optionalString(formData, 'receiverNationalCode'),
    receiverPhone: optionalString(formData, 'receiverPhone'),
    signatureDataUrl: optionalString(formData, 'signatureDataUrl'),
    deliveredAt: optionalString(formData, 'deliveredAt'),
  })
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 400 })
  }
  const input = parsed.data

  const photoEntry = formData.get('photo')
  if (photoEntry !== null && !(photoEntry instanceof File)) {
    return NextResponse.json({ error: 'عکس نامعتبر است' }, { status: 400 })
  }
  const photoFile = photoEntry instanceof File && photoEntry.size > 0 ? photoEntry : null
  if (photoFile && photoFile.size > MAX_PHOTO_SIZE) {
    return NextResponse.json({ error: 'حجم عکس نباید بیشتر از ۱۰ مگابایت باشد' }, { status: 400 })
  }

  // card 19: read offline replay headers (sent by card 16's service worker)
  const isOffline = req.headers.get('x-barname-offline') === '1'
  const queuedAt = req.headers.get('x-barname-queued-at') ?? undefined

  let deliveredAt = new Date()
  if (input.deliveredAt) {
    const parsedDate = new Date(input.deliveredAt)
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'تاریخ تحویل نامعتبر است' }, { status: 400 })
    }
    deliveredAt = parsedDate
  }

  // 🔴 §ت۹: فقط شهر خودش — همین یک کوئری هم بارنامه را می‌آورد هم مرز شعبه را می‌سنجد؛
  // یک waybillId از شعبه‌ی دیگر دقیقاً همان نتیجه‌ی «بارنامه‌ای یافت نشد» را می‌دهد (۴۰۳)، تا
  // وجود/عدم‌وجود شناسه هیچ اطلاعاتی به درخواست‌دهنده‌ی نامربوط ندهد.
  const waybill = await db.waybill.findFirst({
    where: { id: input.waybillId, carrierId: viewer.carrierId, destBranchId: viewer.branchId },
  })
  if (!waybill) return NextResponse.json({ error: 'دسترسی غیرمجاز به این بارنامه' }, { status: 403 })

  // آپلود پیش از تراکنش: S3 درون `$transaction` رول‌بک نمی‌شود، پس بهتر است فایل‌ها فقط وقتی
  // بالا می‌روند که مجوز شهر از قبل تأیید شده (کوئری بالا).
  const signatureKey = input.signatureDataUrl ? await putSignature(input.signatureDataUrl, waybill.id) : null
  const cargoPhotoKey = photoFile ? await putPhoto(photoFile, waybill.id) : null

  // 🔴 مبلغ وصولی هرگز از بدنه‌ی درخواست نمی‌آید — فقط از خودِ بارنامه محاسبه می‌شود.
  const collectedAmount = waybill.freightMode === 'COLLECT' ? waybill.amount : 0

  const result = await db.$transaction(async (tx) => {
    // Replay-safe برای کارت ۱۶: upsert روی `waybillId` (یکتا، schema.prisma:181) — یک POST
    // تکراری همان ردیف را برمی‌گرداند، هرگز ردیف دوم و هرگز خطای ۵۰۰. ردیف موجود هرگز
    // بازنویسی نمی‌شود (`update: {}`) تا یک ارسال دوباره نتواند امضا/عکس اولین تحویل را عوض کند.
    const existing = await tx.delivery.findUnique({ where: { waybillId: waybill.id } })

    const delivery = await tx.delivery.upsert({
      where: { waybillId: waybill.id },
      create: {
        carrierId: viewer.carrierId,
        waybillId: waybill.id,
        receiverName: input.receiverName,
        receiverNationalCode: input.receiverNationalCode ?? null,
        receiverPhone: input.receiverPhone,
        signatureKey,
        cargoPhotoKey,
        collectedAmount,
        deliveredByUserId: viewer.userId,
        deliveredAt,
      },
      update: {},
    })

    if (!existing) {
      await tx.waybill.update({
        where: { id: waybill.id },
        data: { status: 'DELIVERED', closedAt: deliveredAt },
      })

      await logActivity(tx, {
        userId: viewer.userId,
        userEmail: viewer.userIdentity,
        action: 'DELIVERY_REGISTERED',
        entity: 'Waybill',
        entityId: waybill.id,
        description: `بارنامه ${waybill.number} به ${input.receiverName} تحویل شد`,
        carrierId: viewer.carrierId,
        offline: isOffline,
        queuedAt,
      })
    }

    return { delivery, isNew: !existing }
  })

  if (result.isNew) {
    // ت۱۰: پیامک واقعی فرستاده نمی‌شود (`@atlas/sms` در devMode) — فقط ردیف صندوق ساختگی.
    await sendSms({
      carrierId: viewer.carrierId,
      to: waybill.senderPhone,
      template: 'waybill_delivered',
      body: `بارنامه ${waybill.number} در مقصد تحویل داده شد.`,
      waybillId: waybill.id,
    })
  }

  return NextResponse.json({ success: true, data: result.delivery }, { status: result.isNew ? 201 : 200 })
}
