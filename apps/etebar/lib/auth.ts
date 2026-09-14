import NextAuth from "next-auth"
import { createAuthOptions } from "@atlas/auth"
import { db } from "@/lib/db"
import { personnelCanSignIn } from "@/lib/personnel/attendance"

export const authOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
  // فرد «غیبت» آخرین لیست کارکنان وارد نمی‌شود (فقط نقش PERSONNEL — lib/personnel/attendance.ts)
  canSignIn: personnelCanSignIn,
})

export default NextAuth(authOptions)
