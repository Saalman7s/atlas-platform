// ورود رمزعبوری موقت برای S1-A/S1-B — فقط برای تأیید اینکه شش ترکیب
// roleKey×tier قابل ورودند. جریان OTP روی @atlas/sms، lib/auth/capabilities.ts
// و هلپرهای requireCapability()/requireTenant() در S1-C جایگزین/تکمیلش می‌کنند.
import NextAuth, { type NextAuthOptions, type Session } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import type { JWT } from 'next-auth/jwt'
import { db, RoleKey, Tier } from '@/lib/db'

function err(message: string): never {
  throw new Error(message)
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: 'password',
      name: 'Password',
      credentials: {
        mobile: { label: 'موبایل', type: 'text' },
        password: { label: 'رمز عبور', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.mobile || !credentials?.password) err('موبایل و رمز عبور الزامی است')

        const user = await db.user.findUnique({
          where: { mobile: credentials.mobile },
          include: {
            memberships: { take: 1, orderBy: { createdAt: 'asc' } },
            subscriptions: { take: 1, orderBy: { startsAt: 'desc' } },
          },
        })
        if (!user) err('کاربر یافت نشد')
        if (!user.active) err('حساب کاربری غیرفعال است')
        if (!user.passwordHash) err('این حساب از رمز عبور پشتیبانی نمی‌کند')

        const isValid = await bcrypt.compare(credentials.password, user.passwordHash)
        if (!isValid) err('رمز عبور اشتباه است')

        const membership = user.memberships[0]
        if (!membership) err('این کاربر عضو هیچ مؤسسه‌ای نیست')
        const subscription = user.subscriptions[0]

        await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })

        return {
          id: user.id,
          name: user.fullName,
          mobile: user.mobile,
          tenantId: membership.tenantId,
          membershipId: membership.id,
          roleKey: membership.roleKey,
          tier: subscription?.tier ?? Tier.BASIC,
        }
      },
    }),
  ],
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    async jwt({ token, user }: { token: JWT; user?: unknown }) {
      if (user) {
        const u = user as {
          id: string
          name: string
          mobile: string
          tenantId: string
          membershipId: string
          roleKey: RoleKey
          tier: Tier
        }
        token.id = u.id
        token.mobile = u.mobile
        token.tenantId = u.tenantId
        token.membershipId = u.membershipId
        token.roleKey = u.roleKey
        token.tier = u.tier
      }
      return token
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (session.user) {
        const s = session.user as Session['user'] & {
          id: string
          mobile: string
          tenantId: string
          membershipId: string
          roleKey: RoleKey
          tier: Tier
        }
        s.id = token.id as string
        s.mobile = token.mobile as string
        s.tenantId = token.tenantId as string
        s.membershipId = token.membershipId as string
        s.roleKey = token.roleKey as RoleKey
        s.tier = token.tier as Tier
      }
      return session
    },
  },
  pages: { signIn: '/login', error: '/login' },
  secret: process.env.NEXTAUTH_SECRET,
}

export default NextAuth(authOptions)
