import NextAuth from 'next-auth'
import { createAuthOptions } from '@atlas/auth'
import { db } from '@/lib/db'

export const authOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
  loginPage: '/login',
})

export default NextAuth(authOptions)
