import NextAuth from "next-auth"
import { createAuthOptions } from "@atlas/auth"
import { db } from "@/lib/db"
import { personnelCanSignIn } from "@/lib/personnel/attendance"

const baseAuthOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
  // فرد «غیبت» آخرین لیست کارکنان وارد نمی‌شود (فقط نقش PERSONNEL — lib/personnel/attendance.ts)
  canSignIn: personnelCanSignIn,
})

// ورود با OTP در اعتبار بسته است (PACK.md تصمیم ۶) — provider ی `otp` از خروجی فیلتر می‌شود،
// نه از `packages/core/auth`، چون آن پکیج مشترک است و vakil-yar هنوز از آن provider
// استفاده می‌کند (apps/vakil-yar/app/login/page.tsx:102).
export const authOptions = {
  ...baseAuthOptions,
  providers: baseAuthOptions.providers.filter((provider) => provider.id !== 'otp'),
}

export default NextAuth(authOptions)
