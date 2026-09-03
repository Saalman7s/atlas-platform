// Source: apps/bazaar/types/next-auth.d.ts
// Role از `@prisma/kalapix-client` می‌آید (کلاینت تولیدشدهٔ خود کالاپیکس)، نه از
// `@atlas/database` — که `index.ts`‌اش یک stub خالی است و واقعاً Role را export
// نمی‌کند.
import { Role } from '@prisma/kalapix-client'
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name: string
      email: string
      phone?: string
      role: Role
      actualRole?: Role
      viewMode?: 'admin' | 'personal'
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

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: Role
    actualRole?: Role
    viewMode?: 'admin' | 'personal'
    organizationId?: string
    phone?: string
    lastLoginAt?: string
  }
}
