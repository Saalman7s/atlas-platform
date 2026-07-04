import NextAuth, { type NextAuthOptions, type Session } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import type { JWT } from 'next-auth/jwt'
import { db, Role } from '@/lib/db'

function err(message: string): never {
  throw new Error(message)
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: 'password',
      name: 'Password',
      credentials: {
        username: { label: 'نام کاربری', type: 'text' },
        password: { label: 'رمز عبور', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) err('نام کاربری و رمز عبور الزامی است')

        const user = await db.user.findUnique({ where: { username: credentials.username }, include: { tenant: true } })
        if (!user) err('کاربر یافت نشد')
        if (!user.active) err('حساب کاربری غیرفعال است')
        if (user.tenant && !user.tenant.active) err('مجموعه‌ی شما غیرفعال شده است')

        const isValid = await bcrypt.compare(credentials.password, user.passwordHash)
        if (!isValid) err('رمز عبور اشتباه است')

        return {
          id: user.id,
          name: user.fullName,
          username: user.username,
          role: user.role,
          tenantId: user.tenantId ?? undefined,
        }
      },
    }),
  ],
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    async jwt({ token, user }: { token: JWT; user?: unknown }) {
      if (user) {
        const u = user as { id: string; name: string; username: string; role: Role; tenantId?: string }
        token.id = u.id
        token.username = u.username
        token.role = u.role
        token.tenantId = u.tenantId
      }
      return token
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (session.user) {
        const s = session.user as Session['user'] & { id: string; username: string; role: Role; tenantId?: string }
        s.id = token.id as string
        s.username = token.username as string
        s.role = token.role as Role
        s.tenantId = token.tenantId as string | undefined
      }
      return session
    },
  },
  pages: { signIn: '/login', error: '/login' },
  secret: process.env.NEXTAUTH_SECRET,
}

export default NextAuth(authOptions)
