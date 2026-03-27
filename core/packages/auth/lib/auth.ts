import NextAuth, { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import { prisma as db } from "@etebar/database"
import bcrypt from "bcryptjs"
import { JWT } from "next-auth/jwt"
import { Session } from "next-auth"

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(db),
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        identifier: { label: "ایمیل یا موبایل", type: "text" },
        password: { label: "رمز عبور", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials?.password) {
          throw new Error(
            JSON.stringify({ code: 400, message: "ایمیل/موبایل و رمز عبور الزامی است" })
          )
        }

        const identifier = credentials.identifier.trim()
        const isEmail = identifier.includes("@")

        const user = await db.user.findFirst({
          where: isEmail ? { email: identifier } : { phone: identifier },
        })

        if (!user || !user.password) {
          throw new Error(
            JSON.stringify({ code: 401, message: "ایمیل یا رمز عبور اشتباه است" })
          )
        }

        const isPasswordValid = await bcrypt.compare(credentials.password, user.password)
        if (!isPasswordValid) {
          throw new Error(
            JSON.stringify({ code: 401, message: "ایمیل یا رمز عبور اشتباه است" })
          )
        }

        if (!user.isActive) {
          throw new Error(
            JSON.stringify({ code: 403, message: "حساب کاربری غیرفعال شده است" })
          )
        }

        await db.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        })

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone ?? undefined,
          role: user.role,
          organizationId: user.organizationId ?? undefined,
          lastLoginAt: new Date().toISOString(),
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user }: { token: JWT; user?: any }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.organizationId = user.organizationId
        token.phone = user.phone
        token.lastLoginAt = user.lastLoginAt
      }
      return token
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as import("@prisma/client").Role
        session.user.organizationId = token.organizationId as string | undefined
        session.user.phone = token.phone as string | undefined
        session.user.lastLoginAt = token.lastLoginAt as string | undefined
      }
      return session
    },
  },
  pages: {
    signIn: "/login",
    error: "/error",
  },
  secret: process.env.NEXTAUTH_SECRET,
}

export default NextAuth(authOptions)
