export type BazaarRole = 'SUPER_ADMIN' | 'ADMIN' | 'OPERATOR'

export interface UserRow {
  id: string
  name: string
  email: string
  phone: string | null
  role: BazaarRole
  isActive: boolean
  organizationId: string | null
  createdAt: string
}

export const ROLE_LABELS: Record<BazaarRole, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
}

export const ASSIGNABLE_ROLES: BazaarRole[] = ['ADMIN', 'OPERATOR']
