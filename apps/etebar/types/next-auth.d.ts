import { Role } from "@atlas/database"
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
    organizationId?: string
    phone?: string
    lastLoginAt?: string
  }
}
