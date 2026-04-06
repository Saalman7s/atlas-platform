
export interface SessionUser {
  id: string
  name: string
  email: string
  phone?: string
  role: string
  organizationId?: string
  lastLoginAt?: string
}
