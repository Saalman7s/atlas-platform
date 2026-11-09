// Source: apps/etebar/app/dashboard/suppliers/[id]/page.tsx (server page + edit form pattern)
import { notFound, redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { CityForm } from '../../_components/city-form'
import type { Role } from '@prisma/barname-client'

export default async function EditCityPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  const { id } = await params
  const carrierId = session.user.organizationId
  if (!carrierId) redirect('/login')

  const city = await db.city.findFirst({ where: { id, carrierId } })
  if (!city) notFound()

  return <CityForm initialData={{ id: city.id, name: city.name }} />
}
