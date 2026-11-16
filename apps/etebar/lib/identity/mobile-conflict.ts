/**
 * برخورد موبایلِ تازه‌تأییدشده (شاهکار + ثبت‌احوال + OTP) با رکورد دیگر — PACK.md ETB-M15-06،
 * تصمیم سعید ۱۴۰۵/۰۸/۱۷: موبایلی که ادمین در فهرست پرسنل وارد کرده («پیش‌پر») مرجع نیست و فقط
 * قابل تغییر است. وقتی یک شماره برای یک کد ملی واقعاً تأیید شد (شاهکار+ثبت‌احوال+OTP):
 *
 * - اگر همان شماره به‌عنوان پیش‌پرِ **تأییدنشده** روی رکورد زندهٔ دیگری (همان سازمان) نشسته،
 *   آن یکی `null` می‌شود — دیگر مرجع نبود، فقط یک حدس قدیمی بود.
 * - اگر خودش روی رکورد دیگری **تأییدشده** نشسته، یا روی `User` دیگری ثبت شده، خطای واقعی:
 *   کسی دیگر واقعاً صاحب همین شماره است.
 * - اگر ردیف رقیب دارای سهم، شماره عضویت، یا نام+تاریخ تولد یکسان با ثبت‌نام‌کننده باشد،
 *   موبایلش پاک می‌شود (ثبت‌نام ادامه می‌یابد) **و** `identityReviewStatus=NEEDS_REVIEW` می‌گیرد
 *   تا ادمین ادغام دستی انجام دهد — ETB-M24.
 *
 * فقط داخل همان `$transaction`ی که مقدار جدید را می‌نویسد صدا زده شود — هم برای atomicity، هم
 * تا رقابت دو ثبت‌نام هم‌زمان روی همین شماره با unique constraint دیتابیس هم محافظت شود.
 */
import type { Prisma } from '@prisma/etebar-client'

export class IdentityMobileConflictError extends Error {}

/** پیش‌پر تأییدشده است یا نه — مستقل از `IdentitySnapshotPersonnel` کامل تا فراخوانی با select کوچک ممکن باشد */
export function isConflictMobileVerified(row: { mobile: string | null; mobileVerifiedAt: Date | null; mobileVerifiedNumber: string | null }): boolean {
  return !!row.mobileVerifiedAt && !!row.mobile && row.mobileVerifiedNumber === row.mobile
}

/** مقایسهٔ روز (بدون ساعت) برای تطبیق تاریخ تولد — هر دو Date آبجکت معتبر باشند */
function isSameDay(a: Date, b: Date): boolean {
  return a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10)
}

export async function resolveMobileConflicts(
  tx: Prisma.TransactionClient,
  input: {
    organizationId: string
    mobile: string
    excludePersonnelId?: string | null
    excludeUserId?: string | null
    /** نام و تاریخ تولد ثبت‌نام‌کننده — برای تشخیص رکورد «هم‌نامِ هم‌تاریخ» که نباید بی‌صدا پاک شود */
    registrantFirstName?: string | null
    registrantLastName?: string | null
    registrantBirthDate?: Date | null
  },
): Promise<void> {
  const conflictingPersonnel = await tx.personnel.findFirst({
    where: {
      organizationId: input.organizationId,
      mobile: input.mobile,
      deletedAt: null,
      ...(input.excludePersonnelId ? { id: { not: input.excludePersonnelId } } : {}),
    },
    select: {
      id: true,
      mobile: true,
      mobileVerifiedAt: true,
      mobileVerifiedNumber: true,
      membershipNumber: true,
      firstName: true,
      lastName: true,
      birthDate: true,
    },
  })
  if (conflictingPersonnel) {
    if (isConflictMobileVerified(conflictingPersonnel)) {
      throw new IdentityMobileConflictError('این شماره موبایل قبلاً برای عضو دیگری تأیید شده است')
    }

    // بررسی می‌کنیم آیا ردیف رقیب «ارزشمند» است و پاک‌کردن بی‌صدا کافی نیست
    const hasShare = !!(await tx.share.findFirst({ where: { personnelId: conflictingPersonnel.id }, select: { id: true } }))
    const hasMembership = !!conflictingPersonnel.membershipNumber
    const sameNameAndBirthDate =
      !!input.registrantFirstName &&
      !!input.registrantLastName &&
      !!input.registrantBirthDate &&
      !!conflictingPersonnel.birthDate &&
      conflictingPersonnel.firstName === input.registrantFirstName &&
      conflictingPersonnel.lastName === input.registrantLastName &&
      isSameDay(conflictingPersonnel.birthDate, input.registrantBirthDate)

    const needsManualMerge = hasShare || hasMembership || sameNameAndBirthDate

    if (needsManualMerge) {
      const reasons: string[] = []
      if (hasShare) reasons.push('سهم ثبت‌شده')
      if (hasMembership) reasons.push(`شماره عضویت ${conflictingPersonnel.membershipNumber}`)
      if (sameNameAndBirthDate) reasons.push('نام و تاریخ تولد یکسان با ثبت‌نام‌کننده')

      const note = `موبایل پیش‌پر هنگام ثبت‌نام پاک شد؛ ردیف نیاز به بررسی ادغام دستی دارد (${reasons.join('، ')})`
      await tx.personnel.update({
        where: { id: conflictingPersonnel.id },
        data: { mobile: null, identityReviewStatus: 'NEEDS_REVIEW', identityReviewNote: note },
      })
      console.warn(
        `identity: موبایل پیش‌پر Personnel (id=${conflictingPersonnel.id}) پاک شد و برای ادغام دستی علامت‌گذاری شد — ${reasons.join('، ')}`,
      )
    } else {
      await tx.personnel.update({ where: { id: conflictingPersonnel.id }, data: { mobile: null } })
      console.warn(
        `identity: پیش‌پر موبایل Personnel دیگر (id=${conflictingPersonnel.id}) چون همین شماره برای فرد دیگری تأیید شد، پاک شد`,
      )
    }
  }

  const conflictingUser = await tx.user.findFirst({
    where: { phone: input.mobile, ...(input.excludeUserId ? { id: { not: input.excludeUserId } } : {}) },
    select: { id: true },
  })
  if (conflictingUser) {
    throw new IdentityMobileConflictError('این شماره موبایل قبلاً برای کاربر دیگری در سامانه ثبت شده است')
  }
}
