// Source: apps/etebar/types/next-auth.d.ts
// NOTE: Role imported from @prisma/ai-print-client (ai-print's own generated
// client), not @atlas/database — that package's index.ts is an intentionally
// empty re-export stub and does not actually export Role (see apps/mizban's
// equivalent file, which imports Role from @prisma/mizban-client the same way).
import { Role } from "@prisma/ai-print-client"
import "next-auth"
import "next-auth/jwt"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      name: string
      email: string
      phone?: string
      role: Role
      /** نقش واقعی کاربر — همیشه ثابت، برخلاف role که در «پنل شخصی» موقتاً override می‌شود */
      actualRole?: Role
      /** آیا مدیر داره پنل شخصی (پرسنلی) خودش رو می‌بینه یا پنل مدیریت عادی */
      viewMode?: "admin" | "personal"
      organizationId?: string
      lastLoginAt?: string
    }
  }

  interface User {
    id: string
    name: string
    email: string
    phone?: string
    role: Role
    organizationId?: string
    lastLoginAt?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: Role
    actualRole?: Role
    viewMode?: "admin" | "personal"
    organizationId?: string
    phone?: string
    lastLoginAt?: string
  }
}
