import { RoleKey } from '@prisma/vakil-yar-client'
import 'next-auth'
import 'next-auth/jwt'

type PlatformRole = 'SUPER_ADMIN' | 'ADMIN' | 'SUPPORT'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name: string
      mobile: string
      // کاربر مدیریت پلتفرم عضو هیچ Tenantی نیست — این فیلدها برایش undefined هستند
      tenantId?: string
      membershipId?: string
      roleKey?: RoleKey
      planKey?: string
      // محاسبه‌شده در سرور هنگام ورود (lib/auth.ts) — برای گیت همگام سایدبار در کلاینت
      capabilities?: string[]
      isPlatformAdmin: boolean
      platformRole?: PlatformRole
    }
  }

  interface User {
    id: string
    name: string
    mobile: string
    tenantId?: string
    membershipId?: string
    roleKey?: RoleKey
    planKey?: string
    capabilities?: string[]
    isPlatformAdmin: boolean
    platformRole?: PlatformRole
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    mobile: string
    tenantId?: string
    membershipId?: string
    roleKey?: RoleKey
    planKey?: string
    capabilities?: string[]
    isPlatformAdmin?: boolean
    platformRole?: PlatformRole
  }
}
