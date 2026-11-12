// Source: apps/vakil-yar/lib/auth.ts — نه apps/mizban/lib/auth.ts، چون مدل این اپ هم
// mobile @unique دارد (نه username تخت) و نقش از Membership می‌آید (نه یک role تخت روی
// User). فیلدها با اسکیمای smart-org (کارت ۲) هم‌نامند نه با وکیل‌یار: `isActive` نه
// `active`، `Workspace`/`WorkspaceRole` نه `Tenant`/`RoleKey`.
//
// کارت ۷ب: ورود حالا دو مرحله‌ای است — رمز عبور (verifyPassword، از
// app/api/auth/login/start صدا زده می‌شود، سشن نمی‌سازد) ⇒ کد پیامکی (تنها
// CredentialsProvider این فایل، 'otp') ⇒ سشن. یعنی هیچ سشنی بدون کد تایید
// درست ساخته نمی‌شود — authorize ی 'otp' تنها جایی است که `return found.user`
// دارد. محاسبهٔ capabilities/authz عمداً این‌جا نیست — آن مالکیت کارت ۷
// (apps/smart-org/lib/authz/**) است؛ این فایل فقط شناسهٔ Membership/نقش را در
// سشن می‌گذارد تا کارت ۷ رویش بسازد.
import NextAuth, { type NextAuthOptions, type Session } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import type { JWT } from 'next-auth/jwt'
import { db, WorkspaceRole } from '@/lib/db'
import { verifyLoginChallenge } from '@/lib/auth-login-challenge'
import { verifyConsoleOTP } from '@/lib/console/auth/otp'

function err(message: string): never {
  throw new Error(message)
}

// پیش‌فرض ۳۰ دقیقه (خواستهٔ سعید) — SMART_ORG_IDLE_TIMEOUT_MIN نامعتبر/نبودش
// همین پیش‌فرض را می‌دهد، کرش نمی‌کند.
function idleTimeoutSeconds(): number {
  const raw = Number(process.env.SMART_ORG_IDLE_TIMEOUT_MIN)
  const minutes = Number.isFinite(raw) && raw > 0 ? raw : 30
  return minutes * 60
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
  // کارت ۱۶: دسترسی PM برای MEMBERها — بدون تغییر نقش workspace.
  pmManager?: boolean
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
      pmManager: membership?.pmManager ?? false,
    },
  }
}

/**
 * مرحلهٔ ۱ ورود — رمز عبور. از app/api/auth/login/start صدا زده می‌شود، نه از
 * NextAuth signIn(): خروجی‌اش سشن نیست، نشست ورود (login challenge) است. موفق
 * بودنِ این مرحله لاگین نیست — lastLoginAt فقط در authorize ی 'otp' زیر
 * به‌روز می‌شود.
 */
export async function verifyPassword(mobile: string, password: string): Promise<SessionUser> {
  if (!mobile || !password) err('موبایل و رمز عبور الزامی است')

  const found = await loadSessionUser(mobile)
  if (!found) err('کاربر یافت نشد')
  if (!found.isActive) err('حساب کاربری غیرفعال است')
  if (!found.passwordHash) err('این حساب از رمز عبور پشتیبانی نمی‌کند')

  const isValid = await bcrypt.compare(password, found.passwordHash)
  if (!isValid) err('رمز عبور اشتباه است')

  return found.user
}

export const authOptions: NextAuthOptions = {
  providers: [
    // ── کد پیامکی (مرحلهٔ ۲ — تنها راه ساختن سشن) ──────────────
    // محدودیت نرخ/تلاش از همان otp.ts می‌آید (MAX_ATTEMPTS=۳،
    // MAX_SEND_PER_HOUR=۵) — این‌جا چیزی تکرار نمی‌شود.
    CredentialsProvider({
      id: 'otp',
      name: 'OTP',
      credentials: {
        challenge: { label: 'Challenge', type: 'text' },
        code: { label: 'کد تایید', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.challenge || !credentials?.code) err('کد تایید الزامی است')

        const payload = await verifyLoginChallenge(credentials.challenge)
        if (!payload) err('نشست ورود منقضی شده — دوباره وارد شوید')

        const verify = await verifyConsoleOTP(payload.mobile, credentials.code)
        if (!verify.ok) err(verify.error)

        const found = await loadSessionUser(payload.mobile)
        if (!found) err('کاربر یافت نشد')
        if (!found.isActive) err('حساب کاربری غیرفعال است')

        await db.user.update({ where: { id: found.user.id }, data: { lastLoginAt: new Date() } })
        return found.user
      },
    }),
  ],
  // سقف نشستن بی‌کاری (خواستهٔ سعید: ۳۰ دقیقه). sliding است نه absolute: هر
  // بار next-auth سشن را دوباره encode می‌کند (ورود، یا PATCH صریح
  // useSession().update() از IdleSessionGuard) exp از نو می‌شود now+maxAge —
  // خوانشِ صرف (getServerSession در صفحات/API، یا تایمرهای پس‌زمینه که اصلاً
  // این مسیر را صدا نمی‌زنند) چیزی را تمدید نمی‌کند. جزئیات:
  // providers/idle-session-provider.tsx.
  session: { strategy: 'jwt', maxAge: idleTimeoutSeconds() },
  callbacks: {
    async jwt({ token, user, trigger, session }: { token: JWT; user?: unknown; trigger?: string; session?: unknown }) {
      // ویرایش نام در پروفایل (account/edit-profile) ⇒ update({ name }). فقط name پذیرفته می‌شود.
      if (trigger === 'update' && session && typeof (session as { name?: unknown }).name === 'string') {
        token.name = (session as { name: string }).name.trim().slice(0, 100)
      }
      if (user) {
        const u = user as SessionUser
        token.id = u.id
        token.mobile = u.mobile
        token.workspaceId = u.workspaceId
        token.membershipId = u.membershipId
        token.role = u.role
        token.isPlatformAdmin = u.isPlatformAdmin
        token.platformRole = u.platformRole
        token.pmManager = u.pmManager ?? false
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
        s.pmManager = !!token.pmManager
      }
      return session
    },
  },
  pages: { signIn: '/login', error: '/login' },
  secret: process.env.NEXTAUTH_SECRET,
}

export default NextAuth(authOptions)
