// Source: ../../route.ts (همان الگو) — قرارداد تقسیم برای یک شرکت پشتیبان، مختص یک نمایشگاه
// یا پیش‌فرض کلی شرکت (exhibitionId=null). قدیمی‌ها حذف نمی‌شوند — فاکتورهای گذشته باید
// همان قاعدهٔ زمان ثبت خودشان را نگه دارند.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '../../_helpers'

function toInt(value: unknown, fallback: number): number | null {
  if (value === undefined || value === null || value === '') return fallback
  const num = Number(value)
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0) return null
  return num
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id: sponsorCompanyId } = await params
  const company = await db.sponsorCompany.findFirst({ where: { id: sponsorCompanyId, organizationId } })
  if (!company) return jsonError('شرکت پشتیبان یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const raw = (body ?? {}) as Record<string, unknown>
  const exhibitionId = typeof raw.exhibitionId === 'string' && raw.exhibitionId ? raw.exhibitionId : null

  if (exhibitionId) {
    const exhibition = await db.exhibition.findFirst({ where: { id: exhibitionId, organizationId } })
    if (!exhibition) return jsonError('نمایشگاه یافت نشد', 404)
  }

  const companyPercent = toInt(raw.companyPercent, 40)
  const discountPercent = toInt(raw.discountPercent, 20)
  const ceilingPerPerson = toInt(raw.ceilingPerPerson, 5_000_000)

  if (companyPercent === null || companyPercent > 100) return jsonError('درصد سهم شرکت نامعتبر است', 422)
  if (discountPercent === null || discountPercent > 100) return jsonError('درصد تخفیف نامعتبر است', 422)
  if (ceilingPerPerson === null) return jsonError('سقف نامعتبر است', 422)

  const agreement = await db.sponsorAgreement.create({
    data: {
      organizationId,
      sponsorCompanyId,
      exhibitionId,
      companyPercent,
      discountPercent,
      ceilingPerPerson,
    },
    include: { exhibition: { select: { id: true, title: true } } },
  })

  return NextResponse.json({ success: true, data: agreement }, { status: 201 })
}
