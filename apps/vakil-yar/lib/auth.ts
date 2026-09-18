// Source: apps/etebar/lib/auth.ts pattern (via @atlas/auth) — بازنویسی مستقیم چون شکل
// AuthDbUser بسته‌ی @atlas/auth یک role تخت روی User فرض می‌کند، ولی این اپ roleKey را از
// Membership می‌گیرد (چند مؤسسه/چند نقش per کاربر). OTP پیش‌فرض است، رمز عبور جایگزین است —
// دقیقاً رفتار etebar.
import NextAuth, { type NextAuthOptions, type Session } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import type { JWT } from 'next-auth/jwt'
import { basePlanForRole, resolveCapabilities } from '@atlas/entitlements'
import { db, RoleKey } from '@/lib/db'
import { planModel } from '@/lib/auth/capabilities'
import { verifyOTP } from '@/lib/otp'

function err(message: string): never {
  throw new Error(message)
}

type SessionUser = {
  id: string
  name: string
  mobile: string
  // برای کاربر مدیریت پلتفرم (PlatformAdmin) این فیلدها وجود ندارند — او عضو هیچ
  // Tenantی نیست. رجوع به docs/vakil-yar/features/RESUME_SEO.md (جریان تأیید، S1-E).
  tenantId?: string
  membershipId?: string
  roleKey?: RoleKey
  planKey?: string
  // یک‌بار در سرور (اینجا، هنگام ورود) محاسبه و در سشن کش می‌شود — sidebar-menu.tsx (کلاینت)
  // بدون async/DB call می‌تواند چک کند. رجوع به بند ۷ spec S1-G («مرز کلاینت/سرور»).
  capabilities?: string[]
  isPlatformAdmin: boolean
  platformRole?: 'SUPER_ADMIN' | 'ADMIN' | 'SUPPORT'
}

async function loadSessionUser(mobile: string): Promise<
  | { user: SessionUser; passwordHash: string | null; active: boolean }
  | null
> {
  const user = await db.user.findUnique({
    where: { mobile },
    include: {
      memberships: { take: 1, orderBy: { createdAt: 'asc' } },
      subscriptions: { take: 1, orderBy: { startsAt: 'desc' } },
      platformAdmin: true,
    },
  })
  if (!user) return null

  const membership = user.memberships[0]
  if (!membership && !user.platformAdmin) err('این کاربر عضو هیچ مؤسسه‌ای نیست')
  const subscription = user.subscriptions[0]
  const planKey = membership ? (subscription?.planKey ?? basePlanForRole(planModel, membership.roleKey)) : undefined

  let capabilities: string[] = []
  if (membership) {
    if (membership.roleKey === RoleKey.STAFF) {
      const grants = await db.permissionGrant.findMany({
        where: { membershipId: membership.id },
        select: { capability: true },
      })
      capabilities = [...resolveCapabilities(planModel, {
        roleKey: membership.roleKey,
        planKey: planKey ?? '',
        customGrants: grants.map((g) => g.capability),
      })]
    } else if (planKey) {
      capabilities = [...resolveCapabilities(planModel, { roleKey: membership.roleKey, planKey })]
    }
  }

  return {
    active: user.active,
    passwordHash: user.passwordHash,
    user: {
      id: user.id,
      name: user.fullName,
      mobile: user.mobile,
      tenantId: membership?.tenantId,
      membershipId: membership?.id,
      roleKey: membership?.roleKey,
      planKey,
      capabilities,
      isPlatformAdmin: !!user.platformAdmin,
      platformRole: user.platformAdmin?.role,
    },
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    // ── OTP (پیش‌فرض) ────────────────────────────────────────
    CredentialsProvider({
      id: 'otp',
      name: 'OTP',
      credentials: {
        mobile: { label: 'موبایل', type: 'text' },
        code: { label: 'کد تأیید', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.mobile || !credentials?.code) err('موبایل و کد تأیید الزامی است')

        const result = await verifyOTP(credentials.mobile, credentials.code)
        if (!result.ok) err(result.error)

        const found = await loadSessionUser(credentials.mobile)
        if (!found) err('کاربر یافت نشد')
        if (!found.active) err('حساب کاربری غیرفعال است')

        await db.user.update({ where: { id: found.user.id }, data: { lastLoginAt: new Date() } })
        return found.user
      },
    }),
    // ── رمز عبور (جایگزین) ──────────────────────────────────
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
        if (!found.active) err('حساب کاربری غیرفعال است')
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
        token.tenantId = u.tenantId
        token.membershipId = u.membershipId
        token.roleKey = u.roleKey
        token.planKey = u.planKey
        token.capabilities = u.capabilities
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
        s.tenantId = token.tenantId as string | undefined
        s.membershipId = token.membershipId as string | undefined
        s.roleKey = token.roleKey as RoleKey | undefined
        s.planKey = token.planKey as string | undefined
        s.capabilities = token.capabilities as string[] | undefined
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
