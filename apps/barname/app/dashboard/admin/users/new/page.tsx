// Source: apps/etebar/app/dashboard/suppliers/new/page.tsx
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { UserForm } from '../_components/user-form'
import type { Role } from '@prisma/barname-client'

export default async function NewUserPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  return <UserForm />
}
