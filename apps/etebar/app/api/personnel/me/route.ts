import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { getMissingProfileFields, isProfileComplete } from '@/lib/utils/personnel-profile'
import { normalizePersianText } from '@atlas/excel-import'

async function findSelfPersonnel(userPhone: string | null | undefined, userEmail: string | null | undefined) {
  return db.personnel.findFirst({
    where: {
      OR: [
        ...(userPhone ? [{ mobile: userPhone }] : []),
        ...(userEmail ? [{ email: userEmail }] : []),
      ],
      deletedAt: null,
    },
  })
}

/** GET /api/personnel/me — اطلاعات پروفایل پرسنل فعلی + وضعیت تکمیل فرم عضویت */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await findSelfPersonnel(user.phone, user.email)
  if (!personnel) return jsonError('اطلاعات پرسنلی شما یافت نشد', 404)

  return NextResponse.json({
    success: true,
    data: {
      firstName: personnel.firstName,
      lastName: personnel.lastName,
      fatherName: personnel.fatherName,
      nationalCode: personnel.nationalCode,
      birthDate: personnel.birthDate,
      birthPlace: personnel.birthPlace,
      idBookletNumber: personnel.idBookletNumber,
      mobile: personnel.mobile,
      phone: personnel.phone,
      emergencyPhone: personnel.emergencyPhone,
      address: personnel.address,
      postalCode: personnel.postalCode,
      idBookletImageUrl: personnel.idBookletImageUrl,
      nationalCardImageUrl: personnel.nationalCardImageUrl,
      profileComplete: isProfileComplete(personnel),
      missingFields: getMissingProfileFields(personnel),
    },
  })
}

// فقط فیلدهای «فرم عضویت تعاونی» — نه فیلدهای حساس/اداری (nationalCode، employmentStatus،
// monthlyLimit و ...) که فقط مدیر باید تغییرشون بده
const updateSchema = z.object({
  fatherName: z.preprocess((v) => (v != null ? normalizePersianText(String(v)) : null), z.string().min(1).optional().nullable()),
  birthDate: z.coerce.date().optional().nullable(),
  birthPlace: z.preprocess((v) => (v != null ? normalizePersianText(String(v)) : null), z.string().min(1).optional().nullable()),
  idBookletNumber: z.string().min(1).optional().nullable(),
  phone: z.string().optional().nullable(),
  emergencyPhone: z.string().min(1).optional().nullable(),
  address: z.preprocess((v) => (v != null ? normalizePersianText(String(v)) : null), z.string().min(1).optional().nullable()),
  postalCode: z.string().min(1).optional().nullable(),
  // خروجی /api/upload یک مسیر نسبی (/api/files/...) است، نه URL مطلق — z.string().url() ردش می‌کرد
  idBookletImageUrl: z.string().min(1).optional().nullable(),
  nationalCardImageUrl: z.string().min(1).optional().nullable(),
})

/** PATCH /api/personnel/me — تکمیل/ویرایش فیلدهای فرم عضویت توسط خود پرسنل */
export async function PATCH(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await findSelfPersonnel(user.phone, user.email)
  if (!personnel) return jsonError('اطلاعات پرسنلی شما یافت نشد', 404)

  const parsed = updateSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const updated = await db.personnel.update({
    where: { id: personnel.id },
    data: parsed.data,
  })

  return NextResponse.json({
    success: true,
    data: {
      profileComplete: isProfileComplete(updated),
      missingFields: getMissingProfileFields(updated),
    },
  })
}
