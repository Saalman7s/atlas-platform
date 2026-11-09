// Source: apps/etebar/app/dashboard/suppliers/new/page.tsx — DispatchTrip create form
import { notFound, redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { FEATURES } from '@/config/features'
import { Container } from '@atlas/ui'
import { DispatchForm } from '../_components/dispatch-form'
import type { Role } from '@prisma/barname-client'

export default async function NewDispatchPage() {
  if (!FEATURES.dispatch) notFound()

  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  return (
    <Container>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">اعزام جدید</h1>
        <p className="text-muted-foreground text-sm mt-1">اطلاعات سفر حمل بار را وارد کنید</p>
      </div>
      <DispatchForm />
    </Container>
  )
}
