// Source: apps/vakil-yar/lib/auth.ts — نه apps/mizban/lib/auth.ts، چون مدل این اپ هم
// mobile @unique دارد (نه username تخت) و نقش از Membership می‌آید (نه یک role تخت روی
// User). فیلدها با اسکیمای smart-org (کارت ۲) هم‌نامند نه با وکیل‌یار: `isActive` نه
// `active`، `Workspace`/`WorkspaceRole` نه `Tenant`/`RoleKey`.
//
// فاز ۰ فقط شاخهٔ رمز عبور را زنده می‌کند (OTP فاز ۱ است، رجوع به کارت ۵ PACK.md).
// محاسبهٔ capabilities/authz عمداً این‌جا نیست — آن مالکیت کارت ۷
// (apps/smart-org/lib/authz/**) است؛ این فایل فقط شناسهٔ Membership/نقش را در
// سشن می‌گذارد تا کارت ۷ رویش بسازد.
import NextAuth, { type NextAuthOptions, type Session } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import type { JWT } from 'next-auth/jwt'
import { db, WorkspaceRole } from '@/lib/db'

function err(message: string): never {
  throw new Error(message)
}

type SessionUser = {
  id: string
  name: string
  mobile: string
  // کاربر مدیریت پلتفرم (PlatformAdmin) عضو هیچ Workspaceی نیست — این فیلدها
  // برایش undefined می‌مانند.
  workspaceId?: string
  membershipId?: string
  role?: WorkspaceRole
  isPlatformAdmin: boolean
  platformRole?: 'SUPER_ADMIN' | 'ADMIN' | 'SUPPORT'
}

async function loadSessionUser(mobile: string): Promise<
  | { user: SessionUser; passwordHash: string | null; isActive: boolean }
  | null
> {
  const user = await db.user.findUnique({
    where: { mobile },
    include: {
      memberships: { where: { isActive: true }, take: 1, orderBy: { joinedAt: 'asc' } },
      platformAdmin: true,
    },
  })
  if (!user) return null

  const membership = user.memberships[0]
  if (!membership && !user.platformAdmin) err('این کاربر عضو هیچ محیط کاری نیست')

  return {
    isActive: user.isActive,
    passwordHash: user.passwordHash,
    user: {
      id: user.id,
      name: user.fullName,
      mobile: user.mobile,
      workspaceId: membership?.workspaceId,
      membershipId: membership?.id,
      role: membership?.role,
      isPlatformAdmin: !!user.platformAdmin,
      platformRole: user.platformAdmin?.role,
    },
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    // ── رمز عبور (فعال در فاز ۰) ────────────────────────────
    CredentialsProvider({
      id: 'password',
      name: 'Password',
      credentials: {
        mobile: { label: 'موبایل', type: 'text' },
        password: { label: 'رمز عبور', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.mobile || !credentials?.password) err('موبایل و رمز عبور الزامی است')

        const found = await loadSessionUser(credentials.mobile)
        if (!found) err('کاربر یافت نشد')
        if (!found.isActive) err('حساب کاربری غیرفعال است')
        if (!found.passwordHash) err('این حساب از رمز عبور پشتیبانی نمی‌کند')

        const isValid = await bcrypt.compare(credentials.password, found.passwordHash)
        if (!isValid) err('رمز عبور اشتباه است')

        await db.user.update({ where: { id: found.user.id }, data: { lastLoginAt: new Date() } })
        return found.user
      },
    }),
  ],
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    async jwt({ token, user }: { token: JWT; user?: unknown }) {
      if (user) {
        const u = user as SessionUser
        token.id = u.id
        token.mobile = u.mobile
        token.workspaceId = u.workspaceId
        token.membershipId = u.membershipId
        token.role = u.role
        token.isPlatformAdmin = u.isPlatformAdmin
        token.platformRole = u.platformRole
      }
      return token
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (session.user) {
        const s = session.user as Session['user'] & SessionUser
        s.id = token.id as string
        s.mobile = token.mobile as string
        s.workspaceId = token.workspaceId as string | undefined
        s.membershipId = token.membershipId as string | undefined
        s.role = token.role as WorkspaceRole | undefined
        s.isPlatformAdmin = !!token.isPlatformAdmin
        s.platformRole = token.platformRole as SessionUser['platformRole']
      }
      return session
    },
  },
  pages: { signIn: '/login', error: '/login' },
  secret: process.env.NEXTAUTH_SECRET,
}

export default NextAuth(authOptions)
