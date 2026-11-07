/**
 * برخورد موبایلِ تازه‌تأییدشده (شاهکار + ثبت‌احوال + OTP) با رکورد دیگر — PACK.md ETB-M15-06،
 * تصمیم سعید ۱۴۰۵/۰۸/۱۷: موبایلی که ادمین در فهرست پرسنل وارد کرده («پیش‌پر») مرجع نیست و فقط
 * قابل تغییر است. وقتی یک شماره برای یک کد ملی واقعاً تأیید شد (شاهکار+ثبت‌احوال+OTP):
 *
 * - اگر همان شماره به‌عنوان پیش‌پرِ **تأییدنشده** روی رکورد زندهٔ دیگری (همان سازمان) نشسته،
 *   آن یکی `null` می‌شود — دیگر مرجع نبود، فقط یک حدس قدیمی بود.
 * - اگر خودش روی رکورد دیگری **تأییدشده** نشسته، یا روی `User` دیگری ثبت شده، خطای واقعی:
 *   کسی دیگر واقعاً صاحب همین شماره است.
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

export async function resolveMobileConflicts(
  tx: Prisma.TransactionClient,
  input: { organizationId: string; mobile: string; excludePersonnelId?: string | null; excludeUserId?: string | null },
): Promise<void> {
  const conflictingPersonnel = await tx.personnel.findFirst({
    where: {
      organizationId: input.organizationId,
      mobile: input.mobile,
      deletedAt: null,
      ...(input.excludePersonnelId ? { id: { not: input.excludePersonnelId } } : {}),
    },
    select: { id: true, mobile: true, mobileVerifiedAt: true, mobileVerifiedNumber: true },
  })
  if (conflictingPersonnel) {
    if (isConflictMobileVerified(conflictingPersonnel)) {
      throw new IdentityMobileConflictError('این شماره موبایل قبلاً برای عضو دیگری تأیید شده است')
    }
    await tx.personnel.update({ where: { id: conflictingPersonnel.id }, data: { mobile: null } })
    console.warn(
      `identity: پیش‌پر موبایل Personnel دیگر (id=${conflictingPersonnel.id}) چون همین شماره برای فرد دیگری تأیید شد، پاک شد`,
    )
  }

  const conflictingUser = await tx.user.findFirst({
    where: { phone: input.mobile, ...(input.excludeUserId ? { id: { not: input.excludeUserId } } : {}) },
    select: { id: true },
  })
  if (conflictingUser) {
    throw new IdentityMobileConflictError('این شماره موبایل قبلاً برای کاربر دیگری در سامانه ثبت شده است')
  }
}
