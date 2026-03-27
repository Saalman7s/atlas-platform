import { Role } from '@prisma/client'

export interface SessionUser {
  id: string
  name: string
  email: string
  phone?: string
  role: Role
  organizationId?: string
  lastLoginAt?: string
}
