import { RoleKey, Tier } from '@prisma/vakil-yar-client'
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name: string
      mobile: string
      tenantId: string
      membershipId: string
      roleKey: RoleKey
      tier: Tier
    }
  }

  interface User {
    id: string
    name: string
    mobile: string
    tenantId: string
    membershipId: string
    roleKey: RoleKey
    tier: Tier
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    mobile: string
    tenantId: string
    membershipId: string
    roleKey: RoleKey
    tier: Tier
  }
}
