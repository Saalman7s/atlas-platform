import NextAuth, { NextAuthOptions, Session } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { JWT } from "next-auth/jwt"
import { AtlasRole, AtlasUserShape, AtlasAuthConfig } from "./types"

function err(code: number, message: string): never {
  throw new Error(JSON.stringify({ code, message }))
}

export function createAuthOptions(config: AtlasAuthConfig): NextAuthOptions {
  const { db, loginPage = "/login" } = config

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

          await db.oTP.update({ where: { id: otp.id }, data: { isUsed: true } })

          const user = await db.user.findFirst({ where: { phone: credentials.phone } })
          if (!user) err(404, "کاربر یافت نشد")
          if (!user.isActive) err(403, "حساب کاربری غیرفعال است")

          await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
          return {
            id: user.id, name: user.name, email: user.email ?? "",
            phone: user.phone ?? undefined, role: user.role,
            organizationId: user.organizationId ?? undefined,
            lastLoginAt: new Date().toISOString(),
          }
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
          if (!user.password) err(401, "این حساب از رمز عبور پشتیبانی نمی‌کند")

          const isValid = await bcrypt.compare(credentials.password, user.password)
          if (!isValid) err(401, "رمز عبور اشتباه است")

          await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
          return {
            id: user.id, name: user.name, email: user.email ?? "",
            phone: user.phone ?? undefined, role: user.role,
            organizationId: user.organizationId ?? undefined,
            lastLoginAt: new Date().toISOString(),
          }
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
          token.actualRole = u.role
          token.role = u.role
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
          token.role = session.viewMode === "personal" ? "PERSONNEL" : ((token.actualRole as AtlasRole) ?? token.role)
        }
        return token
      },
      async session({ session, token }: { session: Session; token: JWT }) {
        if (session.user) {
          const s = session.user as Session['user'] & AtlasUserShape & { actualRole?: AtlasRole; viewMode?: "admin" | "personal" }
          s.id = token.id as string
          s.role = token.role as AtlasRole
          s.actualRole = (token.actualRole as AtlasRole) ?? (token.role as AtlasRole)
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
