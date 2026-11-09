// Source: apps/etebar/app/dashboard/suppliers/[id]/page.tsx
import { notFound, redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { TariffForm } from '../../_components/tariff-form'
import type { Role } from '@prisma/barname-client'

export default async function EditTariffPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  const { id } = await params
  const carrierId = session.user.organizationId
  if (!carrierId) redirect('/login')

  const tariff = await db.tariff.findFirst({
    where: { id, carrierId },
    select: { id: true, perUnitAmount: true, originCityId: true, destCityId: true, originCity: { select: { name: true } }, destCity: { select: { name: true } } },
  })
  if (!tariff) notFound()

  return (
    <TariffForm
      initialData={{
        id: tariff.id,
        originCityId: tariff.originCityId,
        destCityId: tariff.destCityId,
        perUnitAmount: tariff.perUnitAmount,
        originCity: tariff.originCity,
        destCity: tariff.destCity,
      }}
    />
  )
}
