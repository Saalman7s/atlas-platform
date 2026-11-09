// Source: apps/payroll/lib/auth.ts (+ apps/bazaar/types/next-auth.d.ts for the module augmentation)
//
// `createAuthOptions` از @atlas/auth روی شکل کاربرِ etebar/payroll/bazaar نوشته شده:
// `email` یکتا، `isActive: Boolean`، `lastLoginAt: DateTime?`, `organizationId`.
// مدل `User` این اپ (packages/core/database/prisma/barname/schema.prisma:102) هیچ‌کدام را
// ندارد — فقط `phone`/`password`/`name`/`role`/`isLocked`/`carrierId`/`branchId`.
// کپی verbatim از payroll این‌جا کامپایل می‌شود ولی در اجرا ورود **هر** کاربر را می‌شکند:
//   ۱) `!user.isActive` روی ستونِ نبوده ⇒ `undefined` ⇒ همیشه خطای ۴۰۳ «حساب غیرفعال است»
//   ۲) `db.user.update({ data: { lastLoginAt } })` ⇒ خطای Prisma «Unknown argument»
//   ۳) شناسه‌ی حاوی `@` ⇒ `where: { email }` ⇒ خطای Prisma «Unknown argument email»
// پس db با یک آداپتور نازک به هسته داده می‌شود و قفل حساب (ت۹ «قفل کاربر») در `canSignIn`
// چک می‌شود تا پیام درست («قفل شده») بدهد، نه پیام عمومی «غیرفعال».
import { createAuthOptions } from '@atlas/auth'
import type { Prisma, Role } from '@prisma/barname-client'
import { db } from '@/lib/db'

type AtlasAuthDb = Parameters<typeof createAuthOptions>[0]['db']

const authDb: AtlasAuthDb = {
  user: {
    async findFirst({ where }) {
      // این مدل ستون email ندارد؛ شناسه‌ی ایمیل‌مانند هرگز نمی‌تواند کاربری داشته باشد.
      if ('email' in where) return null

      const user = await db.user.findFirst({ where: where as Prisma.UserWhereInput })
      if (!user) return null

      return {
        id: user.id,
        name: user.name,
        email: null,
        phone: user.phone,
        password: user.password,
        role: user.role,
        // tenant این اپ `Carrier` است (ت۱) — همان نقشی که organizationId در بقیه‌ی اپ‌ها دارد،
        // و از همین راه در JWT/session می‌نشیند: `session.user.organizationId === carrierId`.
        organizationId: user.carrierId,
        isActive: true,
      }
    },
    // ستون lastLoginAt در این مدل نیست؛ نوشتن آن خطای Prisma می‌دهد ⇒ no-op عامدانه.
    async update() {
      return null
    },
  },
}

export const authOptions = createAuthOptions({
  db: authDb,
  canSignIn: async (user) => {
    const row = await db.user.findUnique({ where: { id: user.id }, select: { isLocked: true } })
    if (row?.isLocked) {
      return { ok: false, code: 423, message: 'حساب کاربری شما قفل شده است — با مدیر سامانه تماس بگیرید' }
    }
    return { ok: true }
  },
})

/**
 * augmentation تایپ next-auth. در بقیه‌ی اپ‌ها در `types/next-auth.d.ts` است؛ این‌جا داخل همین
 * فایل آمده چون کارت ۵ مالک `types/**` نیست و این فایل در program هست (module augmentation
 * سراسری عمل می‌کند). انتقالش به `types/next-auth.d.ts` در هر کارت بعدی بی‌خطر است.
 * `actualRole`/`viewMode` فقط برای این‌که callback های هسته تایپ‌شان کامل باشد — این اپ
 * «پنل شخصی» ندارد و viewMode را هرگز ست نمی‌کند.
 */
declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name: string
      email: string
      phone?: string
      role: Role
      actualRole?: Role
      viewMode?: 'admin' | 'personal'
      /** = `Carrier.id` — هر کوئری این اپ carrier-scoped است (ت۱) */
      organizationId?: string
      lastLoginAt?: string
    }
  }

  interface User {
    id: string
    name: string
    email: string
    phone?: string
    role: Role
    organizationId?: string
    lastLoginAt?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: Role
    actualRole?: Role
    viewMode?: 'admin' | 'personal'
    organizationId?: string
    phone?: string
    lastLoginAt?: string
  }
}
