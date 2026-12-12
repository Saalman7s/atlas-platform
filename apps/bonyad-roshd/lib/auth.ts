import NextAuth from 'next-auth'
import type { NextAuthOptions } from 'next-auth'
import type { JWT } from 'next-auth/jwt'
import { createAuthOptions } from '@atlas/auth'
import { db, Role } from '@/lib/db'

if (!process.env.NEXTAUTH_URL && process.env.BONYAD_ROSHD_NEXTAUTH_URL) {
  process.env.NEXTAUTH_URL = process.env.BONYAD_ROSHD_NEXTAUTH_URL
}

const baseAuthOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
  loginPage: '/login',
})

const baseJwt = baseAuthOptions.callbacks?.jwt

export const authOptions: NextAuthOptions = {
  ...baseAuthOptions,
  cookies: {
    ...baseAuthOptions.cookies,
    sessionToken: {
      name: `${process.env.NEXTAUTH_URL?.startsWith('https://') ? '__Secure-' : ''}bonyad-roshd.session-token`,
      options: { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NEXTAUTH_URL?.startsWith('https://') ?? false },
    },
  },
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

      const account = await db.user.findUnique({
        where: { id: userId },
        select: { role: true, isActive: true, organizationId: true },
      })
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
        if (typeof token.organizationId === 'string') {
          const membership = await db.organizationMembership.findUnique({
            where: {
              userId_organizationId: { userId, organizationId: token.organizationId },
            },
            select: { organizationId: true, role: true, active: true, hostingModules: true, organization: { select: { active: true } } },
          })
          if (!membership?.active || !membership.organization.active) {
            throw new Error('عضویت فعال برای مجموعهٔ جاری کاربر پیدا نشد')
          }
          token.organizationId = membership.organizationId
          token.role = membership.role
          token.hostingModules = membership.hostingModules
        } else {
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
