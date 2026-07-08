import { Role, Module } from '@prisma/mizban-client'
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name: string
      username: string
      role: Role
      modules: Module[]
      tenantId?: string
    }
  }

  interface User {
    id: string
    name: string
    username: string
    role: Role
    modules: Module[]
    tenantId?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    username: string
    role: Role
    modules: Module[]
    tenantId?: string
  }
}
