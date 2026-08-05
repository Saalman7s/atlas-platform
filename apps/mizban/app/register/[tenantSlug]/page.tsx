import { notFound } from 'next/navigation'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { findTenantBySlug } from '@/lib/services/tenant-service'
import { getActiveEvent } from '@/lib/services/event-service'
import { RegisterPanel } from './_components/register-panel'

export const metadata = { title: 'ثبت‌نام آنلاین' }

interface PageProps {
  params: Promise<{ tenantSlug: string }>
  searchParams: Promise<{ ref?: string }>
}

export default async function RegisterPage({ params, searchParams }: PageProps) {
  const { tenantSlug } = await params
  const { ref } = await searchParams
  const tenant = await findTenantBySlug(tenantSlug)
  if (!tenant || !tenant.active) notFound()

  const event = await getActiveEvent(tenant.id)

  return (
    <div className="space-y-5">
      <p className="text-center text-sm text-muted-foreground -mt-2">{tenant.name}</p>
      {event ? (
        <RegisterPanel
          tenantSlug={tenantSlug}
          refCode={ref}
          eventStartDate={event.startDate.toISOString().slice(0, 10)}
          eventEndDate={event.endDate.toISOString().slice(0, 10)}
        />
      ) : (
        <Alert variant="warning">
          <AlertTitle>ثبت‌نام فعال نیست</AlertTitle>
          <AlertDescription>در حال حاضر دوره‌ای برای ثبت‌نام فعال نیست؛ لطفاً بعداً مراجعه کنید.</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
