import NextAuth, { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import { prisma as db } from "@atlas/database"
import bcrypt from "bcryptjs"
import { JWT } from "next-auth/jwt"
import { Session } from "next-auth"
import { AtlasRole, AtlasUserShape } from "./types"

type AuthDb = {
  user: {
    findFirst(args: {
      where: { email: string } | { phone: string };
    }): Promise<{
      id: string;
      name: string;
      email: string;
      phone: string | null;
      password: string;
      role: AtlasRole;
      organizationId: string | null;
      isActive: boolean;
    } | null>;
    update(args: {
      where: { id: string };
      data: { lastLoginAt: Date };
    }): Promise<unknown>;
  };
}

const authDb = db as unknown as AuthDb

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

        const user = await authDb.user.findFirst({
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

        await authDb.user.update({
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
    async jwt({ token, user }: { token: JWT; user?: unknown }) {
      if (user) {
        const userPayload = user as AtlasUserShape
        token.id = userPayload.id
        token.role = userPayload.role
        token.organizationId = userPayload.organizationId
        token.phone = userPayload.phone
        token.lastLoginAt = userPayload.lastLoginAt
      }
      return token
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (session.user) {
        const sessionUser = session.user as Session['user'] & AtlasUserShape
        sessionUser.id = token.id as string
        sessionUser.role = token.role as AtlasRole
        sessionUser.organizationId = token.organizationId as string | undefined
        sessionUser.phone = token.phone as string | undefined
        sessionUser.lastLoginAt = token.lastLoginAt as string | undefined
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
