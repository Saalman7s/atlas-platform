import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { PROFILE_REQUIRED_FIELDS, getMissingProfileFields, isProfileComplete, type ProfileRequiredField } from '@/lib/utils/personnel-profile'
import { getIdentityStatus, isFatherNameLocked, isIdentityCurrent, isNationalCodeLocked } from '@/lib/identity/status'
import { getShareEligibility } from '@/lib/personnel/share-eligibility'
import { getIdentityProblems } from '@/lib/identity/identity-problems'
import { getLastCheckOutcomes } from '@/lib/identity/last-check-outcomes'
import { getSabtAhvalLockStatus } from '@/lib/identity/sabt-ahval-lock'
import { normalizePersianText } from '@atlas/excel-import'
import { toJalaliBirthDate } from '@atlas/kyc/utils'
import { IRAN_GEO, citiesOfProvince } from '@/lib/constants/iran-geo'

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
  const sabtAhvalLock = personnel.nationalCode
    ? await getSabtAhvalLockStatus({ nationalCode: personnel.nationalCode, personnelId: personnel.id })
    : null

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
      province: personnel.province,
      city: personnel.city,
      postalCode: personnel.postalCode,
      idBookletImageUrl: personnel.idBookletImageUrl,
      nationalCardImageUrl: personnel.nationalCardImageUrl,
      profileComplete: isProfileComplete(personnel),
      missingFields: getMissingProfileFields(personnel),
      // my-shares-v2 §۱.۶ + ETB-M24: کد ملی بین شاهکار و ثبت احوال مشترک است — به‌محض تأیید
      // هرکدام قفل می‌شود (نه فقط ثبت احوال؛ `isNationalCodeLocked` بخش «رفتار/مرزها» ۳.ts)
      nationalCodeLocked: isNationalCodeLocked(personnel),
      // ETB-M24: تاریخ تولد/نام پدر فقط با ثبت احوال خودشان قفل می‌شوند، نه با وضعیت کلی
      // `VERIFIED` (که شاهکار را هم لازم دارد) — کسی که سیم‌کارتش را از دست داده نباید به‌خاطر
      // شاهکار ناموفق، تاریخ تولدِ از قبل تأییدشده را دوباره قابل ویرایش ببیند
      birthDateLocked: isIdentityCurrent(personnel),
      fatherNameLocked: isFatherNameLocked(personnel),
      identityStatus: getIdentityStatus(personnel),
      identityVerifiedAt: personnel.identityVerifiedAt,
      mobileVerifiedAt: personnel.mobileVerifiedAt,
      identityReviewStatus: personnel.identityReviewStatus,
      rosterStatus: personnel.rosterStatus,
      attendanceStatus: personnel.attendanceStatus,
      shareEligibility: await getShareEligibility(personnel),
      // SHAREHOLDER_REGISTER.md §۵.۲: بنر مشکلات پروفایل/احراز — برای هر سهامدار حتی بدون نیاز به خرید
      identityProblems: getIdentityProblems({ ...personnel, ...lastOutcomes, sabtAhvalLocked: sabtAhvalLock?.locked ?? false }),
    },
  })
}

// فقط فیلدهای «فرم عضویت تعاونی» — نه فیلدهای حساس/اداری (nationalCode، employmentStatus،
// monthlyLimit و ...) که فقط مدیر باید تغییرشون بده
/**
 * فرم تکمیل پروفایل، فیلدهای پرنشده را به‌صورت رشتهٔ خالی می‌فرستد (ذخیرهٔ نیمه‌کاره مجاز است)؛
 * پس رشتهٔ خالی = «مقداری نداده»، نه خطا — وگرنه کاربر پیام خام Zod («خیلی کوچک: string باید >= ۱
 * کاراکتر باشد») می‌گرفت که برایش بی‌معنی است. کامل‌بودن فرم جای دیگری سنجیده می‌شود
 * (`isProfileComplete` + گیت خرید سهم)، نه این‌جا.
 */
const optionalText = z.preprocess(
  (v) => {
    // `undefined` باید `undefined` بماند — فیلدی که فرم نفرستاده «پاک‌شده» نیست. (قبلاً هم
    // `undefined` به `null` تبدیل می‌شد و هم قفل تاریخ تولد/نام پدر را بی‌دلیل فعال می‌کرد و هم
    // در `update` مقدار موجود را پاک می‌کرد.)
    if (v === undefined) return undefined
    if (v === null) return null
    const text = normalizePersianText(String(v)).trim()
    return text === '' ? null : text
  },
  z.string().optional().nullable(),
)

/** مثل بالا ولی بدون نرمال‌سازی متن فارسی — برای فیلدهای عددی/شناسه‌ای و مسیر فایل */
const optionalRaw = z.preprocess(
  (v) => {
    if (v === undefined) return undefined
    if (v === null) return null
    const text = String(v).trim()
    return text === '' ? null : text
  },
  z.string().optional().nullable(),
)

const updateSchema = z.object({
  fatherName: optionalText,
  birthDate: z.coerce.date().optional().nullable(),
  birthPlace: optionalText,
  idIssuePlace: optionalText,
  workPlace: optionalText,
  idBookletNumber: optionalRaw,
  phone: optionalRaw,
  emergencyPhone: optionalRaw,
  address: optionalText,
  // dashboard-polish E: استان/شهر از فهرست ثابت `iran-geo.ts` — اعتبارسنجی در PATCH (مقدار قدیمی ذخیره‌شده مجاز می‌ماند)
  province: optionalText,
  city: optionalText,
  postalCode: optionalRaw,
  // خروجی /api/upload یک مسیر نسبی (/api/files/...) است، نه URL مطلق — z.string().url() ردش می‌کرد
  idBookletImageUrl: optionalRaw,
  nationalCardImageUrl: optionalRaw,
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

  const parsed = updateSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    // پیام خام Zod به کاربر نشان داده نمی‌شود — با نام فارسی همان فیلد جایگزین می‌شود
    const issue = parsed.error.issues[0]
    const field = String(issue?.path?.[0] ?? '')
    const label = field in PROFILE_REQUIRED_FIELDS ? PROFILE_REQUIRED_FIELDS[field as ProfileRequiredField] : null
    console.warn('personnel/me PATCH invalid input:', issue?.path, issue?.code, issue?.message)
    return jsonError(label ? `مقدار «${label}» معتبر نیست` : 'اطلاعات واردشده معتبر نیست', 422)
  }

  // مقایسهٔ «روز» جلالی، نه میلی‌ثانیه: فرم تاریخ را به‌صورت `YYYY-MM-DD` می‌فرستد و اگر مقدار
  // ذخیره‌شده جزء ساعت داشته باشد، مقایسهٔ getTime() بی‌دلیل قفل را فعال و کل ذخیره را رد می‌کرد
  const sameBirthDay =
    parsed.data.birthDate == null || personnel.birthDate == null
      ? parsed.data.birthDate == null && personnel.birthDate == null
      : toJalaliBirthDate(parsed.data.birthDate) === toJalaliBirthDate(personnel.birthDate)

  if (parsed.data.birthDate !== undefined && !sameBirthDay && isIdentityCurrent(personnel)) {
    return jsonError('پس از احراز هویت، تاریخ تولد را فقط مدیر می‌تواند تغییر دهد', 409)
  }

  // SHAREHOLDER_REGISTER.md §۵.۳: نام پدر هم مثل تاریخ تولد از ثبت احوال می‌آید — بعد از احراز
  // هویت فقط مدیر می‌تواند عوضش کند
  if (
    parsed.data.fatherName !== undefined &&
    parsed.data.fatherName !== personnel.fatherName &&
    isFatherNameLocked(personnel)
  ) {
    return jsonError('پس از احراز هویت، نام پدر را فقط مدیر می‌تواند تغییر دهد', 409)
  }

  // استان/شهر: فقط مقدار فهرست ثابت (یا همان مقدار قدیمی ذخیره‌شده، تا ذخیرهٔ بقیهٔ فرم برای دادهٔ قدیمی نشکند)
  const { province, city } = parsed.data
  if (province != null && !(province in IRAN_GEO) && province !== personnel.province) {
    return jsonError('استان انتخاب‌شده معتبر نیست', 422)
  }
  if (city != null) {
    const effectiveProvince = province !== undefined ? province : personnel.province
    if (city !== personnel.city && !citiesOfProvince(effectiveProvince).includes(city)) {
      return jsonError('شهر انتخاب‌شده با استان همخوانی ندارد', 422)
    }
  }

  const updated = await db.personnel.update({
    where: { id: personnel.id },
    // ویرایش صریح هر فیلدی، تأیید پروفایل را می‌پراند (my-shares-v2 §۱.۲-ب) — حتی با مقدار یکسان
    data: { ...parsed.data, profileConfirmedAt: null },
  })

  return NextResponse.json({
    success: true,
    data: {
      profileComplete: isProfileComplete(updated),
      missingFields: getMissingProfileFields(updated),
    },
  })
}
