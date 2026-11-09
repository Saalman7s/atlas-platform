// Source: apps/etebar/app/dashboard/suppliers/[id]/page.tsx
import { notFound, redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { UserForm } from '../../_components/user-form'
import type { Role } from '@prisma/barname-client'

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  const { id } = await params
  const carrierId = session.user.organizationId
  if (!carrierId) redirect('/login')

  const user = await db.user.findFirst({
    where: { id, carrierId },
    select: { id: true, name: true, phone: true, role: true, branchId: true, isLocked: true },
  })
  if (!user) notFound()

  return <UserForm initialData={{ id: user.id, name: user.name, phone: user.phone, role: user.role, branchId: user.branchId, isLocked: user.isLocked }} />
}
