import NextAuth from 'next-auth'
import type { NextAuthOptions } from 'next-auth'
import type { JWT } from 'next-auth/jwt'
import { createAuthOptions } from '@atlas/auth'
import { db as social } from '@/lib/db'
import { db, Role } from '@/bonyad/lib/db'
import { normalizeDigits, normalizeMobile } from '@/bonyad/lib/registration'
import { ensureMirroredAccount } from '@/bonyad/lib/account-bridge'

const baseAuthOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
  loginPage: '/login',
  normalizeOtpCredentials(phone, code) {
    const mobile = normalizeMobile(phone)
    const normalizedCode = normalizeDigits(code)
    if (!mobile || !normalizedCode || !/^\d{6}$/.test(normalizedCode)) return null
    return { phone: mobile, code: normalizedCode }
  },
})

const baseJwt = baseAuthOptions.callbacks?.jwt

export const authOptions: NextAuthOptions = {
  ...baseAuthOptions,
  callbacks: {
    ...baseAuthOptions.callbacks,
    async jwt(params) {
      const token = (await baseJwt?.(params)) as JWT | undefined
      if (!token) return params.token as JWT

      const userId = token.id
      if (!userId) throw new Error('نشست کاربر معتبر نیست')

      const requestedOrganizationId =
        params.trigger === 'update'
          ? (params.session as { organizationId?: unknown } | undefined)?.organizationId
          : undefined
      if (requestedOrganizationId !== undefined && typeof requestedOrganizationId !== 'string') {
        throw new Error('شناسهٔ مجموعه نامعتبر است')
      }

      const [socialAccount, foundationAccount] = await Promise.all([
        social.user.findUnique({ where: { id: userId }, select: { isActive: true, accountStatus: true } }),
        db.user.findUnique({
          where: { id: userId }, select: { role: true, isActive: true, organizationId: true },
        }),
      ])
      if (socialAccount && (!socialAccount.isActive || socialAccount.accountStatus !== 'active')) {
        throw new Error('حساب کاربری غیرفعال است')
      }
      let account = foundationAccount
      // ورود اصلی سامانه هنوز نشست را با client اجتماعی می‌سازد. کاربران قدیمی ممکن است
      // پیش از تکمیل پل دو پایگاه داده وارد شده باشند؛ در اولین درخواست Bonyad، shadow
      // account را با همان id و شماره تلفن ایجاد می‌کنیم تا APIها نشست را گم نکنند.
      if (!account && typeof token.phone === 'string') {
        await ensureMirroredAccount(token.phone)
        account = await db.user.findUnique({
          where: { id: userId },
          select: { role: true, isActive: true, organizationId: true },
        })
      }
      if (!account?.isActive) throw new Error('حساب کاربری غیرفعال است')
      token.actualRole = account.role

      if (account.role === Role.SUPER_ADMIN) {
        token.role = Role.SUPER_ADMIN
        const organizationId = typeof token.organizationId === 'string'
          ? token.organizationId
          : account.organizationId
        if (organizationId) {
          const organization = await db.organization.findFirst({
            where: { id: organizationId, active: true },
            select: { id: true },
          })
          if (!organization && requestedOrganizationId) {
            throw new Error('دسترسی به این مجموعه مجاز نیست')
          }
          token.organizationId = organization?.id
        } else {
          token.organizationId = undefined
        }
        token.hostingModules = ['RECEPTION', 'GATE', 'DEPOSIT']
      } else {
        if (typeof token.organizationId !== 'string' && account.organizationId) {
          token.organizationId = account.organizationId
        }
        // نشست ساخته‌شده در اپ اجتماعی ممکن است شناسهٔ مجموعه‌ای از پایگاه دادهٔ دیگر را
        // همراه داشته باشد. چنین شناسه‌ای در این پایگاه عضویت ندارد و قبلاً همین باعث
        // خطای JWT و بیرون انداختن کاربر از همهٔ صفحه‌های میزبان می‌شد؛ حالا فقط پاک می‌شود.
        if (typeof token.organizationId === 'string') {
          const organizationExists = await db.organization.findFirst({
            where: { id: token.organizationId, active: true },
            select: { id: true },
          })
          if (!organizationExists) {
            const fallbackMembership = await db.organizationMembership.findFirst({
              where: { userId, active: true, organization: { active: true } },
              select: { organizationId: true },
              orderBy: { createdAt: 'asc' },
            })
            token.organizationId = fallbackMembership?.organizationId ?? account.organizationId ?? undefined
          }
        }
        const membership = typeof token.organizationId === 'string'
          ? await db.organizationMembership.findUnique({
              where: {
                userId_organizationId: { userId, organizationId: token.organizationId },
              },
              select: { organizationId: true, role: true, active: true, hostingModules: true, organization: { select: { active: true } } },
            })
          : null
        if (membership?.active && membership.organization.active) {
          token.organizationId = membership.organizationId
          token.role = membership.role
          token.hostingModules = membership.hostingModules
        } else {
          // کاربر بدون عضویت فعال: نشست معتبر می‌ماند تا بتواند مجموعهٔ خودش را انتخاب کند.
          token.organizationId = undefined
          token.role = account.role
          token.hostingModules = []
        }
      }

      return token
    },
    async session(params) {
      const session = (await baseAuthOptions.callbacks?.session?.(params)) ?? params.session
      if (session.user) {
        ;(session.user as typeof session.user & { modules?: string[] }).modules =
          ((params.token as JWT & { hostingModules?: string[] }).hostingModules) ?? []
      }
      return session
    },
  },
}

export default NextAuth(authOptions)
