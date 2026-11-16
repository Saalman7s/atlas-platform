import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clientIp, jsonError } from '@/lib/api-helpers'
import { personnelVerifySchema } from '@/lib/validations/personnel-auth'
import { getEnrollmentSettings, isRegistrationClosed, enrollmentClosedMessage, enrollmentClosedResponse } from '@/lib/settings/enrollment-deadline'
import { getOffRosterSettings, isOffRosterAllowed, offRosterApprovalMode } from '@/lib/settings/off-roster-registration'
import { getIdentityModeRegistration } from '@/lib/identity/settings'
import { isIdentityCurrent, isMobileCurrent } from '@/lib/identity/status'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { getTenantName } from '@/lib/organization/tenant-name'
import { verifiedPersonnelData, normalizedRegistryNames, type RegistryNames } from '@/lib/identity/apply-verification'
import { jalaliBirthDateToGregorian } from '@/lib/identity/jalali-birth-date'
import { resolveMobileConflicts, IdentityMobileConflictError } from '@/lib/identity/mobile-conflict'
import { getSabtAhvalLockStatus, SABT_AHVAL_LOCK_MESSAGE } from '@/lib/identity/sabt-ahval-lock'
import type { Prisma } from '@prisma/etebar-client'

/**
 * POST /api/auth/personnel/verify
 * مرحله‌ی ۱ ثبت‌نام پرسنل: بررسی وجود پرسنل + احراز هویت زحل (IDENTITY_VERIFICATION.md §۷.۳)
 *
 * registration-v2 (PACK.md تصمیم‌های ۱/۲): یک فرم برای همه — شاغل و بازنشستهٔ در فهرست. جستجو
 * فقط با کد ملی در `Personnel` (`deletedAt: null`) — نه کد پرسنلی، نه نوع استخدام. نام/
 * نام‌خانوادگی پرسیده نمی‌شود؛ از ثبت احوال می‌آید و تطبیق نام دیگر مانع ثبت‌نام نیست (تصمیم ۴).
 *
 * نتیجهٔ احراز هویت این‌جا فقط چک و لاگ می‌شود — نوشتن snapshot روی رکورد در `register` انجام
 * می‌شود (بعد از OTP؛ به کلاینت اعتماد نمی‌شود، بخش ۷.۳).
 */
export async function POST(req: NextRequest) {
  // گیت مهلت ثبت‌نام — زودترین نقطه در مسیر ثبت‌نام پرسنل شاغل
  const enrollmentSettings = await getEnrollmentSettings()
  if (isRegistrationClosed(enrollmentSettings)) {
    return enrollmentClosedResponse(enrollmentClosedMessage(enrollmentSettings))
  }

  const body = await req.json().catch(() => null)
  const parsed = personnelVerifySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { mobile, nationalCode, birthDate, consent } = parsed.data

  let personnel = await db.personnel.findFirst({
    where: { nationalCode, deletedAt: null },
    include: { organization: { select: { name: true } } },
  })

  // ETB-M15-03: سازگاری با داده‌ی قدیمی — کد ملی‌هایی که بدون padding ذخیره شده‌اند
  // (مثلاً «123456789» به‌جای «0123456789»). اگر با کد نرمال‌شده پیدا نشد، با شکل
  // بی‌صفرِ ابتدایی هم جستجو می‌شود.
  // TODO: بعد از اجرای migration نرمال‌سازی کد ملی روی همهٔ رکوردها، این fallback حذف شود.
  if (!personnel && nationalCode.startsWith('0')) {
    const withoutLeadingZeros = nationalCode.replace(/^0+/, '')
    if (withoutLeadingZeros) {
      personnel = await db.personnel.findFirst({
        where: { nationalCode: withoutLeadingZeros, deletedAt: null },
        include: { organization: { select: { name: true } } },
      })
    }
  }

  if (!personnel) {
    // registration-v2 PACK.md تصمیم ۳ — کد ملی در فهرست نیست: اگر تنظیم خاموش است، رفتار
    // پیش‌فرض قبلی عوض نمی‌شود (۴۰۴ همان پیام). اگر روشن است، مسیر ثبت‌نام خارج از فهرست
    // (کارت ۰۶) اجرا می‌شود — بی رکورد قبلی، رکورد فقط بعد از VERIFIED ساخته می‌شود.
    const offRosterSettings = await getOffRosterSettings()
    if (!isOffRosterAllowed(offRosterSettings)) {
      return NextResponse.json({
        success: false,
        error: 'NOT_IN_ROSTER',
        message: 'شما در فهرست پرسنل سامانه نیستید — با مدیریت تماس بگیرید.',
      }, { status: 404 })
    }
    return registerOffRosterPersonnel(req, { mobile, nationalCode, birthDate, consent }, offRosterSettings)
  }
  if (personnel.status === 'INACTIVE') {
    return NextResponse.json({ success: false, error: 'PERSONNEL_INACTIVE' }, { status: 403 })
  }
  // ETB-M15-06 تصمیم ۱/۴ — موبایلِ روی رکورد («پیش‌پر» ادمین، یا حتی موبایل تأییدشدهٔ قبلی) دیگر
  // مرجع نیست و این‌جا مانع نمی‌شود؛ شاهکار+ثبت‌احوال (پایین‌تر) تصمیم واقعی می‌گیرند. تنها حالتی
  // که زودتر بسته می‌شود: پرسنلِ از قبل ثبت‌نام‌کرده‌ای که دقیقاً همان موبایلِ فعلی‌اش را دوباره
  // تایپ کرده — برای او این فرم بی‌معناست، باید وارد شود، نه ثبت‌نام دوباره.
  if (personnel.userId && personnel.mobile === mobile) {
    return NextResponse.json({ success: false, error: 'ALREADY_REGISTERED' }, { status: 409 })
  }
  // از این‌جا به بعد دو حالت ممکن است: پرسنل هنوز ثبت‌نام نکرده (userId خالی)، یا پرسنلِ
  // ثبت‌نام‌کرده‌ای که موبایل تازه‌ای تایپ کرده — «انتقال حساب» چون موبایل قبلی/سیم‌کارت را از
  // دست داده (تصمیم ۴). هر دو از همین مسیر شاهکار+ثبت‌احوال رد می‌شوند؛ `register` (بعد از OTP)
  // بر اساس `personnel.userId` تصمیم می‌گیرد رکورد تازه بسازد یا حساب موجود را منتقل کند.
  const isAccountRecovery = !!personnel.userId

  // قفل تلاش‌های self-service ثبت احوال (درخواست سعید) — بعد از ۳ شکست NOT_MATCHED برای این
  // کد ملی، تلاش بعدی مسدود است تا مدیر ریست کند؛ جدا از rate-limit.ts (آن ۲۴ساعته و هر دو چک را
  // می‌بیند، این یکی دائمی و فقط ثبت احوال)
  const sabtAhvalLock = await getSabtAhvalLockStatus({ nationalCode, personnelId: personnel.id })
  if (sabtAhvalLock.locked) {
    return NextResponse.json({ success: false, error: 'SABT_AHVAL_LOCKED', message: SABT_AHVAL_LOCK_MESSAGE }, { status: 423 })
  }

  // احراز هویت در ثبت‌نام همیشه enforce است (PACK.md تصمیم ۵) — getIdentityModeRegistration
  // دیگر 'off' برنمی‌گرداند، پس شرط‌های قبلی به فراخوانی بی‌قیدوشرط تبدیل شدند.
  const mode = await getIdentityModeRegistration()
  const outcome = await verifyPersonnel({
    context: 'REGISTER',
    mode,
    personnelId: personnel.id,
    organizationId: personnel.organizationId,
    actorUserId: null,
    ipAddress: clientIp(req),
    consent,
    nationalCode,
    mobile,
    birthDate,
    // نام رکورد عمداً داده نمی‌شود — تطبیق نام دیگر مانع ثبت‌نام نیست (PACK.md تصمیم ۴)؛
    // `decide.ts` با `recordFirstName`/`recordLastName` نامعلوم همیشه `VERIFIED` برمی‌گرداند.
    mobileAlreadyCurrent: isMobileCurrent({ ...personnel, mobile, nationalCode }),
    identityAlreadyCurrent: isIdentityCurrent({ ...personnel, nationalCode, birthDate }),
    rateLimit: true,
  })

  if (outcome.code !== 'VERIFIED') {
    const { message, httpStatus } = identityOutcomeMessage(outcome, await getTenantName(personnel.organizationId))
    return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
  }

  return NextResponse.json({
    success: true,
    personnelId: personnel.id,
    organizationName: personnel.organization.name,
    // برای UI فاز ۵ — پیام غیبت پیشاپیش در مرحلهٔ ۳ نشان داده می‌شود (§۷.۳)؛ منبع مرجع همچنان
    // پاسخ `register` (`signInBlocked`) است، این فیلد فقط برای اطلاع‌رسانی زودهنگام است.
    attendanceStatus: personnel.attendanceStatus,
    // ETB-M15-06 تصمیم ۴ — فقط برای پیام/متن UI؛ `register` خودش از `personnel.userId` تشخیص می‌دهد
    accountRecovery: isAccountRecovery,
  })
}

/**
 * ثبت‌نام خارج از فهرست (PACK.md تصمیم ۳، کارت ۰۶) — کد ملی در `Personnel` نیست و تنظیم
 * `registration.allowOffRoster` روشن است. برخلاف مسیر بالا (پرسنل فهرستی)، این‌جا رکوردی
 * برای تطبیق نام نیست (§بالا، همان دلیلی که `recordFirstName`/`recordLastName` داده نمی‌شود)،
 * و snapshot احراز هویت *همین‌جا* روی رکورد تازه نوشته می‌شود — نه در `register` — چون رکورد
 * تا این لحظه وجود نداشت تا snapshotی روی آن بنشیند. منطق ساخت رکورد از
 * `app/api/auth/personnel/retired/create/route.ts:96-112` گرفته شده (organizationId از
 * `db.organization.findFirst`، `status: 'ACTIVE'`) — بی کد پرسنلی و بی نام ورودی کاربر
 * (نام از ثبت احوال می‌آید، PACK.md تصمیم ۱).
 */
async function registerOffRosterPersonnel(
  req: NextRequest,
  input: { mobile: string; nationalCode: string; birthDate: string; consent: boolean },
  offRosterSettings: Record<string, string>,
) {
  const { mobile, nationalCode, birthDate, consent } = input

  const organization = await db.organization.findFirst({ select: { id: true, name: true } })
  if (!organization) return jsonError('سازمانی در سامانه یافت نشد — با پشتیبانی تماس بگیرید', 500)

  // قفل تلاش‌های self-service ثبت احوال — بدون رکورد `Personnel`، فقط با کد ملی شمرده می‌شود
  const sabtAhvalLock = await getSabtAhvalLockStatus({ nationalCode })
  if (sabtAhvalLock.locked) {
    return NextResponse.json({ success: false, error: 'SABT_AHVAL_LOCKED', message: SABT_AHVAL_LOCK_MESSAGE }, { status: 423 })
  }

  // احراز هویت در ثبت‌نام همیشه enforce است (PACK.md تصمیم ۵) — همان mode پرسنل فهرستی
  const mode = await getIdentityModeRegistration()
  const outcome = await verifyPersonnel({
    context: 'REGISTER',
    mode,
    personnelId: null,
    organizationId: organization.id,
    actorUserId: null,
    ipAddress: clientIp(req),
    consent,
    nationalCode,
    mobile,
    birthDate,
    // رکوردی نیست تا نام ورودی (که اصلاً گرفته نمی‌شود) با آن تطبیق داده شود
    rateLimit: true,
  })

  if (outcome.code !== 'VERIFIED') {
    const { message, httpStatus } = identityOutcomeMessage(outcome, organization.name)
    return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
  }

  const registry: RegistryNames | null = outcome.registryPerson
    ? { firstName: outcome.registryPerson.firstName, lastName: outcome.registryPerson.lastName, fatherName: outcome.registryPerson.fatherName }
    : null

  if (!registry) {
    // گارد ایمنی — نباید برسد: چک‌های پیش‌فرض شاملNATIONAL_IDENTITY‌اند، پس VERIFIED همیشه
    // registryPerson دارد. اگر provider روزی رفتار کرد، به‌جای ساخت رکورد بی‌نام، خطا بده.
    console.error('registerOffRosterPersonnel: VERIFIED outcome بی registryPerson')
    return jsonError('خطای پیکربندی سرویس هویت — با پشتیبانی تماس بگیرید', 500)
  }

  const approvalMode = offRosterApprovalMode(offRosterSettings)

  try {
    // `verifiedPersonnelData` برای `update` تایپ شده (همهٔ فیلدها اختیاری/قابل‌عملگر) — این‌جا
    // برای `create` به کار می‌رود، پس به مقدارهای خام (نه عملگر) cast می‌شود؛ در عمل چون ورودی
    // همیشه مقدار ساده (نه `FieldUpdateOperationsInput`) می‌سازد، این cast امن است. `firstName`/
    // `lastName` (الزامی در `create`، برخلاف `update`) جدا و صریح از `normalizedRegistryNames`
    // ست می‌شوند تا نوع اختیاری `verifiedData` مانع `create` نشود.
    const verifiedData = verifiedPersonnelData({ nationalCode, birthDate, mobile, registry }) as Partial<Prisma.PersonnelUncheckedCreateInput>
    const normalizedName = normalizedRegistryNames(registry)

    const created = await db.$transaction(async (tx) => {
      // ETB-M15-06 تصمیم ۱ — موبایل تازه‌تأییدشده ممکن است به‌عنوان پیش‌پر روی رکورد دیگری در
      // همین سازمان نشسته باشد؛ قبل از `create` حل می‌شود (پاک می‌شود اگر تأییدنشده، وگرنه خطا)
      await resolveMobileConflicts(tx, {
        organizationId: organization.id,
        mobile,
        registrantFirstName: normalizedName.firstName,
        registrantLastName: normalizedName.lastName,
        registrantBirthDate: jalaliBirthDateToGregorian(birthDate),
      })
      return tx.personnel.create({
        data: {
          ...verifiedData,
          organizationId: organization.id,
          mobile,
          firstName: normalizedName.firstName,
          lastName: normalizedName.lastName,
          fatherName: normalizedName.fatherName,
          status: 'ACTIVE',
          selfRegisteredOffRoster: true,
          rosterStatus: 'NOT_LISTED',
          registrationRequestedAt: new Date(),
          registrationApprovalStatus: approvalMode === 'ADMIN' ? 'PENDING' : 'NONE',
        },
      })
    })

    return NextResponse.json({
      success: true,
      personnelId: created.id,
      organizationName: organization.name,
      attendanceStatus: created.attendanceStatus,
    })
  } catch (err: unknown) {
    if (err instanceof IdentityMobileConflictError) return jsonError(err.message, 409)
    if (err && typeof err === 'object' && 'code' in err && err.code === 'P2002') {
      return jsonError('این کد ملی یا شماره موبایل قبلاً ثبت شده است', 409)
    }
    throw err
  }
}
