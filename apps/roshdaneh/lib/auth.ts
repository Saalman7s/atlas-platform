import NextAuth from 'next-auth'
import type { NextAuthOptions } from 'next-auth'
import { createAuthOptions } from '@atlas/auth'
import { db } from '@/lib/db'

const baseAuthOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
  loginPage: '/login',
  async canSignIn(user) {
    return 'accountStatus' in user && user.accountStatus === 'active'
      ? { ok: true }
      : { ok: false, code: 403, message: 'حساب کاربری غیرفعال است' }
  },
})

export const authOptions: NextAuthOptions = {
  ...baseAuthOptions,
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    ...baseAuthOptions.callbacks,
    async jwt(params) {
      const token = await baseAuthOptions.callbacks!.jwt!(params)
      if (!params.user) {
        const account = await db.user.findUnique({
          where: { id: token.id }, select: { isActive: true, accountStatus: true },
        })
        if (!account?.isActive || account.accountStatus !== 'active') throw new Error('حساب کاربری غیرفعال است')
      }
      return token
    },
  },
}

export default NextAuth(authOptions)
