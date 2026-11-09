// Source: apps/etebar/app/dashboard/suppliers/[id]/page.tsx
import { notFound, redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { BranchForm } from '../../_components/branch-form'
import type { Role } from '@prisma/barname-client'

export default async function EditBranchPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  const { id } = await params
  const carrierId = session.user.organizationId
  if (!carrierId) redirect('/login')

  const branch = await db.branch.findFirst({ where: { id, carrierId } })
  if (!branch) notFound()

  return <BranchForm initialData={{ id: branch.id, name: branch.name, cityId: branch.cityId, numberPrefix: branch.numberPrefix }} />
}
