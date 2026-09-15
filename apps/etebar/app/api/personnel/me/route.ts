import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { getMissingProfileFields, isProfileComplete } from '@/lib/utils/personnel-profile'
import { getIdentityStatus, isIdentityCurrent } from '@/lib/identity/status'
import { getShareEligibility } from '@/lib/personnel/share-eligibility'
import { getIdentityProblems } from '@/lib/identity/identity-problems'
import { getLastCheckOutcomes } from '@/lib/identity/last-check-outcomes'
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

/** GET /api/personnel/me — اطلاعات پروفایل پرسنل فعلی + وضعیت تکمیل فرم عضویت + احراز هویت */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await findSelfPersonnel(user.phone, user.email)
  if (!personnel) return jsonError('اطلاعات پرسنلی شما یافت نشد', 404)

  const lastOutcomes = await getLastCheckOutcomes(personnel.id)

  return NextResponse.json({
    success: true,
    data: {
      firstName: personnel.firstName,
      lastName: personnel.lastName,
      fatherName: personnel.fatherName,
      nationalCode: personnel.nationalCode,
      birthDate: personnel.birthDate,
      birthPlace: personnel.birthPlace,
      idIssuePlace: personnel.idIssuePlace,
      workPlace: personnel.workPlace,
      employmentStatus: personnel.employmentStatus,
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
      identityStatus: getIdentityStatus(personnel),
      identityVerifiedAt: personnel.identityVerifiedAt,
      mobileVerifiedAt: personnel.mobileVerifiedAt,
      identityReviewStatus: personnel.identityReviewStatus,
      rosterStatus: personnel.rosterStatus,
      attendanceStatus: personnel.attendanceStatus,
      shareEligibility: await getShareEligibility(personnel),
      // SHAREHOLDER_REGISTER.md §۵.۲: بنر مشکلات پروفایل/احراز — برای هر سهامدار حتی بدون نیاز به خرید
      identityProblems: getIdentityProblems({ ...personnel, ...lastOutcomes }),
    },
  })
}

// فقط فیلدهای «فرم عضویت تعاونی» — نه فیلدهای حساس/اداری (nationalCode، employmentStatus،
// monthlyLimit و ...) که فقط مدیر باید تغییرشون بده
const updateSchema = z.object({
  fatherName: z.preprocess((v) => (v != null ? normalizePersianText(String(v)) : null), z.string().min(1).optional().nullable()),
  birthDate: z.coerce.date().optional().nullable(),
  birthPlace: z.preprocess((v) => (v != null ? normalizePersianText(String(v)) : null), z.string().min(1).optional().nullable()),
  idIssuePlace: z.preprocess((v) => (v != null ? normalizePersianText(String(v)) : null), z.string().min(1).optional().nullable()),
  workPlace: z.preprocess((v) => (v != null ? normalizePersianText(String(v)) : null), z.string().min(1).optional().nullable()),
  idBookletNumber: z.string().min(1).optional().nullable(),
  phone: z.string().optional().nullable(),
  emergencyPhone: z.string().min(1).optional().nullable(),
  address: z.preprocess((v) => (v != null ? normalizePersianText(String(v)) : null), z.string().min(1).optional().nullable()),
  postalCode: z.string().min(1).optional().nullable(),
  // خروجی /api/upload یک مسیر نسبی (/api/files/...) است، نه URL مطلق — z.string().url() ردش می‌کرد
  idBookletImageUrl: z.string().min(1).optional().nullable(),
  nationalCardImageUrl: z.string().min(1).optional().nullable(),
})

/**
 * PATCH /api/personnel/me — تکمیل/ویرایش فیلدهای فرم عضویت توسط خود پرسنل.
 * اگر تاریخ تولد از قبل با ثبت احوال تأیید شده، تغییرش را رد می‌کنیم — فقط مدیر می‌تواند
 * بعد از هشدار باطل‌شدن احراز عوضش کند (IDENTITY_VERIFICATION.md §۷.۵).
 */
export async function PATCH(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await findSelfPersonnel(user.phone, user.email)
  if (!personnel) return jsonError('اطلاعات پرسنلی شما یافت نشد', 404)

  const parsed = updateSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  if (
    parsed.data.birthDate !== undefined &&
    parsed.data.birthDate?.getTime() !== personnel.birthDate?.getTime() &&
    isIdentityCurrent(personnel)
  ) {
    return jsonError('پس از احراز هویت، تاریخ تولد را فقط مدیر می‌تواند تغییر دهد', 409)
  }

  // SHAREHOLDER_REGISTER.md §۵.۳: نام پدر هم مثل تاریخ تولد از ثبت احوال می‌آید — بعد از احراز
  // هویت فقط مدیر می‌تواند عوضش کند
  if (
    parsed.data.fatherName !== undefined &&
    parsed.data.fatherName !== personnel.fatherName &&
    isIdentityCurrent(personnel)
  ) {
    return jsonError('پس از احراز هویت، نام پدر را فقط مدیر می‌تواند تغییر دهد', 409)
  }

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
