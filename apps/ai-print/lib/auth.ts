import NextAuth from "next-auth"
import { createAuthOptions } from "@atlas/auth"
import { authDb } from "@/lib/auth-db"

export const authOptions = createAuthOptions({
  db: authDb as unknown as Parameters<typeof createAuthOptions>[0]['db'],
})

export default NextAuth(authOptions)
