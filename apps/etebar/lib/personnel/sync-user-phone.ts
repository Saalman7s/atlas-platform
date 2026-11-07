import type { Prisma } from '@prisma/etebar-client'

/**
 * ETB-M15-03: سینک User.phone با mobile جدید پرسنل، داخل یک Prisma transaction.
 *
 * اگر موبایل جدید از قبل روی User دیگری ثبت باشد، `PhoneConflictError` پرتاب می‌کند
 * تا route آن را خارج از transaction بگیرد و ۴۰۹ فارسی بدهد. transaction به‌طور
 * خودکار rollback می‌شود (پرتاب خطا کافی است).
 *
 * هر دو PUT (ویرایش کامل) و PATCH (ویرایش جزئی) در `[id]/route.ts` از این تابع
 * استفاده می‌کنند — نگه‌داشتن منطق در یک جا مانع drift بین دو مسیر می‌شود.
 */
export class PhoneConflictError extends Error {
  constructor() {
    super('phone_conflict')
    this.name = 'PhoneConflictError'
  }
}

export async function syncUserPhone(
  tx: Prisma.TransactionClient,
  userId: string,
  newMobile: string | null,
): Promise<void> {
  if (newMobile !== null) {
    const existing = await tx.user.findUnique({ where: { phone: newMobile }, select: { id: true } })
    if (existing && existing.id !== userId) throw new PhoneConflictError()
  }
  await tx.user.update({ where: { id: userId }, data: { phone: newMobile } })
}
