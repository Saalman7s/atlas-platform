import { Role } from '@prisma/bonyad-roshd-client'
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
      organizationId?: string
      actualRole?: Role
      viewMode?: 'admin' | 'personal'
    }
  }

  interface User {
    id: string
    name: string
    email: string
    phone?: string
    role: Role
    organizationId?: string
    actualRole?: Role
    viewMode?: 'admin' | 'personal'
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: Role
    organizationId?: string
    actualRole?: Role
    viewMode?: 'admin' | 'personal'
  }
}
