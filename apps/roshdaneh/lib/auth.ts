import NextAuth from 'next-auth'
import type { NextAuthOptions } from 'next-auth'
import { createAuthOptions } from '@atlas/auth'
import { db } from '@/lib/db'

const baseAuthOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
  loginPage: '/login',
})

export const authOptions: NextAuthOptions = {
  ...baseAuthOptions,
  secret: process.env.NEXTAUTH_SECRET,
}

export default NextAuth(authOptions)
