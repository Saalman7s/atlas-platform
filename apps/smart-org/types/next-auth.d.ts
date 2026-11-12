// Source: apps/vakil-yar/types/next-auth.d.ts (الگو) — فیلدها از lib/auth.ts
import { WorkspaceRole } from '@prisma/smart-org-client'
import 'next-auth'
import 'next-auth/jwt'

type PlatformRole = 'SUPER_ADMIN' | 'ADMIN' | 'SUPPORT'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name: string
      mobile: string
      // کاربر مدیریت پلتفرم عضو هیچ Workspaceی نیست — این فیلدها برایش undefined هستند
      workspaceId?: string
      membershipId?: string
      role?: WorkspaceRole
      isPlatformAdmin: boolean
      platformRole?: PlatformRole
      // کارت ۱۶: دسترسی PM برای MEMBERها (pmManager=true) — بدون تغییر نقش workspace.
      pmManager?: boolean
    }
  }

  interface User {
    id: string
    name: string
    mobile: string
    workspaceId?: string
    membershipId?: string
    role?: WorkspaceRole
    isPlatformAdmin: boolean
    platformRole?: PlatformRole
    pmManager?: boolean
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    mobile: string
    workspaceId?: string
    membershipId?: string
    role?: WorkspaceRole
    isPlatformAdmin?: boolean
    platformRole?: PlatformRole
    pmManager?: boolean
  }
}
