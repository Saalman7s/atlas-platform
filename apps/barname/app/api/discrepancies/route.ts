// Source: apps/etebar/app/api/upload/route.ts:14-60 (`formData()` + `File` + size guard) +
// apps/etebar/app/api/suppliers/route.ts:1-30 (zod body validation shape) — same pair
// `api/deliveries/route.ts` is built from. Discrepancies are not queued offline (card 16's scope
// is waybills + deliveries only), so this is a plain `create`, no upsert.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { putPhoto } from '@/lib/server/upload'
import { logActivity } from '@/lib/server/activity-log'
import { sendSms } from '@/lib/server/sms'
import { resolveDistributionViewer } from '@/app/dashboard/distribution/_lib/distribution-access'
import {
  discrepancyFormSchema,
  DISCREPANCY_ALLOWED_KEYS,
} from '@/app/dashboard/distribution/_components/discrepancy-schema'

const MAX_PHOTO_SIZE = 10 * 1024 * 1024 // 10MB، همان سقف apps/etebar/app/api/upload/route.ts
const MAX_PHOTOS = 6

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

  for (const key of formData.keys()) {
    if (!DISCREPANCY_ALLOWED_KEYS.has(key)) {
      return NextResponse.json({ error: `فیلد غیرمجاز: ${key}` }, { status: 400 })
    }
  }

  const parsed = discrepancyFormSchema.safeParse({
    waybillId: optionalString(formData, 'waybillId'),
    kind: optionalString(formData, 'kind'),
    count: optionalString(formData, 'count'),
    description: optionalString(formData, 'description'),
  })
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 400 })
  }
  const input = parsed.data

  const photoEntries = formData.getAll('photos')
  if (photoEntries.some((entry) => !(entry instanceof File))) {
    return NextResponse.json({ error: 'عکس نامعتبر است' }, { status: 400 })
  }
  const photoFiles = (photoEntries as File[]).filter((file) => file.size > 0)
  if (photoFiles.length > MAX_PHOTOS) {
    return NextResponse.json({ error: `حداکثر ${MAX_PHOTOS} عکس قابل پیوست است` }, { status: 400 })
  }
  if (photoFiles.some((file) => file.size > MAX_PHOTO_SIZE)) {
    return NextResponse.json({ error: 'حجم هر عکس نباید بیشتر از ۱۰ مگابایت باشد' }, { status: 400 })
  }

  // 🔴 §ت۹: فقط شهر خودش — همین کوئری هم بارنامه را می‌آورد هم مرز شعبه را می‌سنجد؛ یک
  // waybillId از شعبه‌ی دیگر دقیقاً همان نتیجه‌ی «یافت نشد» را می‌دهد (۴۰۳).
  const waybill = await db.waybill.findFirst({
    where: { id: input.waybillId, carrierId: viewer.carrierId, destBranchId: viewer.branchId },
  })
  if (!waybill) return NextResponse.json({ error: 'دسترسی غیرمجاز به این بارنامه' }, { status: 403 })

  // card 19: read offline replay headers (sent by card 16's service worker)
  const isOffline = req.headers.get('x-barname-offline') === '1'
  const queuedAt = req.headers.get('x-barname-queued-at') ?? undefined

  // آپلود پیش از تراکنش، بعد از تأیید مجوز شهر (همان الگوی api/deliveries/route.ts).
  const photoKeys = await Promise.all(photoFiles.map((file) => putPhoto(file, waybill.id)))

  const reportedAt = new Date()

  const discrepancy = await db.$transaction(async (tx) => {
    const created = await tx.discrepancy.create({
      data: {
        carrierId: viewer.carrierId,
        waybillId: waybill.id,
        kind: input.kind,
        description: input.description ?? null,
        count: input.count,
        photoKeys,
        reportedById: viewer.userId,
      },
    })

    await tx.waybill.update({
      where: { id: waybill.id },
      data: { status: input.kind, closedAt: reportedAt },
    })

    await logActivity(tx, {
      userId: viewer.userId,
      userEmail: viewer.userIdentity,
      action: 'DISCREPANCY_REPORTED',
      entity: 'Waybill',
      entityId: waybill.id,
      description: `مغایرت (${input.kind === 'SHORTAGE' ? 'کسری' : 'مفقودی'}) برای بارنامه ${waybill.number} ثبت شد`,
      carrierId: viewer.carrierId,
      offline: isOffline,
      queuedAt,
    })

    return created
  })

  // ت۱۰: پیامک واقعی فرستاده نمی‌شود (`@atlas/sms` در devMode) — فقط ردیف صندوق ساختگی.
  await sendSms({
    carrierId: viewer.carrierId,
    to: waybill.senderPhone,
    template: 'waybill_discrepancy',
    body: `برای بارنامه ${waybill.number} مغایرت (${input.kind === 'SHORTAGE' ? 'کسری' : 'مفقودی'}) ثبت شد.`,
    waybillId: waybill.id,
  })

  return NextResponse.json({ success: true, data: discrepancy }, { status: 201 })
}
