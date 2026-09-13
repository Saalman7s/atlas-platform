import NextAuth, { NextAuthOptions, Session, User } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { JWT } from "next-auth/jwt"
import { AtlasRole, AtlasUserShape, AtlasAuthConfig } from "./types"

function err(code: number, message: string): never {
  throw new Error(JSON.stringify({ code, message }))
}

/**
 * هر اپ در `types/next-auth.d.ts` خودش `User['role']` را با انومِ `Role` مخصوص خودش
 * (`@prisma/<app>-client`) تعریف می‌کند. این بسته آن انوم‌ها را نمی‌شناسد و `role` را
 * به‌صورت `string` از دیتابیس می‌خواند (`AuthDbUser`)، پس این cast اجتناب‌ناپذیر است.
 *
 * چرا تا امروز لازم نبود: `etebar` تنها مصرف‌کنندهٔ این بسته بود و `Role` را از
 * `@atlas/database` ایمپورت می‌کند که `src/index.ts`‌اش فقط `export {}` است — یعنی
 * `Role` آنجا عملاً `any` می‌شد و ناسازگاری پنهان می‌ماند. `bazaar` که `Role` واقعی را
 * از `@prisma/bazaar-client` ایمپورت کرد، این شکاف را آشکار کرد.
 */
function toAuthUser(user: AtlasUserShape): User {
  return user as unknown as User
}

export function createAuthOptions(config: AtlasAuthConfig): NextAuthOptions {
  const { db, loginPage = "/login", canSignIn } = config

  return {
    providers: [
      // ── OTP (اولویت اول) ────────────────────────────────
      CredentialsProvider({
        id: "otp",
        name: "OTP",
        credentials: {
          phone: { label: "موبایل", type: "text" },
          code: { label: "کد تأیید", type: "text" },
        },
        async authorize(credentials) {
          if (!credentials?.phone || !credentials?.code) err(400, "موبایل و کد تأیید الزامی است")
          if (!db.oTP) err(501, "OTP در این اپلیکیشن پشتیبانی نمی‌شود")

          const otp = await db.oTP.findFirst({
            where: { mobile: credentials.phone, code: credentials.code, isUsed: false },
          })
          if (!otp) err(401, "کد تأیید نامعتبر است")
          if (new Date() > otp.expiresAt) err(401, "کد تأیید منقضی شده است")
          if (otp.attempts >= 3) err(429, "تعداد تلاش بیش از حد. کد جدید درخواست کنید")

          const user = await db.user.findFirst({ where: { phone: credentials.phone } })
          if (!user) err(404, "کاربر یافت نشد")
          if (!user.isActive) err(403, "حساب کاربری غیرفعال است")

          // چک canSignIn قبل از مصرف کد (isUsed: true) تا کد برای فردی که سیاست ورود اپ رد
          // می‌کند، بی‌جهت مصرف نشود — او می‌تواند بعداً با همان کد دوباره تلاش کند.
          const signInDecision = await canSignIn?.(user)
          if (signInDecision && !signInDecision.ok) err(signInDecision.code, signInDecision.message)

          await db.oTP.update({ where: { id: otp.id }, data: { isUsed: true } })
          await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
          return toAuthUser({
            id: user.id, name: user.name, email: user.email ?? "",
            phone: user.phone ?? undefined, role: user.role as AtlasRole,
            organizationId: user.organizationId ?? undefined,
            lastLoginAt: new Date().toISOString(),
          })
        },
      }),

      // ── Password (اولویت دوم) ───────────────────────────
      CredentialsProvider({
        id: "password",
        name: "Password",
        credentials: {
          identifier: { label: "ایمیل یا موبایل", type: "text" },
          password: { label: "رمز عبور", type: "password" },
        },
        async authorize(credentials) {
          if (!credentials?.identifier || !credentials?.password) err(400, "ایمیل/موبایل و رمز عبور الزامی است")

          const id = credentials.identifier.trim()
          const user = await db.user.findFirst({
            where: id.includes("@") ? { email: id } : { phone: id },
          })

          if (!user) err(404, "کاربر یافت نشد")
          if (!user.isActive) err(403, "حساب کاربری غیرفعال است")

          const signInDecision = await canSignIn?.(user)
          if (signInDecision && !signInDecision.ok) err(signInDecision.code, signInDecision.message)

          if (!user.password) err(401, "این حساب از رمز عبور پشتیبانی نمی‌کند")

          const isValid = await bcrypt.compare(credentials.password, user.password)
          if (!isValid) err(401, "رمز عبور اشتباه است")

          await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
          return toAuthUser({
            id: user.id, name: user.name, email: user.email ?? "",
            phone: user.phone ?? undefined, role: user.role as AtlasRole,
            organizationId: user.organizationId ?? undefined,
            lastLoginAt: new Date().toISOString(),
          })
        },
      }),
    ],
    session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
    callbacks: {
      async jwt({
        token,
        user,
        trigger,
        session,
      }: {
        token: JWT
        user?: unknown
        trigger?: string
        session?: { organizationId?: string; viewMode?: "admin" | "personal" }
      }) {
        if (user) {
          const u = user as AtlasUserShape
          token.id = u.id
          // role در تایپ augment‌شدهٔ هر اپ انومِ خودِ آن اپ است؛ این بسته فقط string
          // می‌شناسد، پس cast به تایپ همان اپ (JWT['role']) اجتناب‌ناپذیر است.
          token.actualRole = u.role as JWT['actualRole']
          token.role = u.role as JWT['role']
          token.organizationId = u.organizationId
          token.phone = u.phone
          token.lastLoginAt = u.lastLoginAt
          token.viewMode = "admin"
        }
        if (trigger === "update" && session?.organizationId !== undefined) {
          token.organizationId = session.organizationId
        }
        if (trigger === "update" && session?.viewMode !== undefined) {
          // «پنل شخصی» فقط یک role override موقت روی همون session است — نه یک
          // کاربر جدا. چون تمام endpoint‌های scoped-به-پرسنل از قبل با
          // مطابقت mobile === user.phone پیدا می‌شن (نه با role مستقیم)،
          // همین جابه‌جایی role کافیه تا داده‌ی خودِ همون پرسنل نشون داده بشه،
          // بدون نیاز به تغییر هیچ API دیگه‌ای.
          token.viewMode = session.viewMode
          // "PERSONNEL" فقط در اپ‌هایی که این نقش را دارند (etebar) معنا دارد؛ اپ‌های
          // دیگر این شاخه را هرگز trigger نمی‌کنند چون viewMode را ست نمی‌کنند.
          token.role =
            session.viewMode === "personal"
              ? ("PERSONNEL" as JWT['role'])
              : (token.actualRole ?? token.role)
        }
        return token
      },
      async session({ session, token }: { session: Session; token: JWT }) {
        if (session.user) {
          // عمداً با AtlasUserShape تلاقی داده نمی‌شود: آن role را AtlasRole (اتحاد ۶ مقداری)
          // می‌داند و اپ‌ها انوم باریک‌تر خودشان را — تلاقیِ این دو، نوعِ غیرقابل‌انتساب می‌سازد.
          const s = session.user as Session['user'] & {
            id: string
            actualRole?: Session['user']['role']
            viewMode?: "admin" | "personal"
            organizationId?: string
            phone?: string
            lastLoginAt?: string
          }
          s.id = token.id as string
          s.role = token.role
          s.actualRole = token.actualRole ?? token.role
          s.viewMode = (token.viewMode as "admin" | "personal" | undefined) ?? "admin"
          s.organizationId = token.organizationId as string | undefined
          s.phone = token.phone as string | undefined
          s.lastLoginAt = token.lastLoginAt as string | undefined
        }
        return session
      },
    },
    pages: { signIn: loginPage, error: "/error" },
    secret: config.secret ?? process.env.NEXTAUTH_SECRET,
  }
}

export default NextAuth
