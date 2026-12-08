import { notFound } from 'next/navigation'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { findTenantBySlug } from '@/bonyad/lib/hosting/services/tenant-service'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getCapacityStatus } from '@/bonyad/lib/hosting/services/stats-service'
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
  const capacity = event ? await getCapacityStatus(tenant.id, event.id) : null
  const isFull = !!capacity && capacity.male.isFull && capacity.female.isFull

  return (
    <div className="space-y-5">
      <p className="text-center text-sm text-muted-foreground -mt-2">{tenant.name}</p>
      {!event ? (
        <Alert variant="warning">
          <AlertTitle>ثبت‌نام فعال نیست</AlertTitle>
          <AlertDescription>در حال حاضر دوره‌ای برای ثبت‌نام فعال نیست؛ لطفاً بعداً مراجعه کنید.</AlertDescription>
        </Alert>
      ) : isFull ? (
        <EmptyState
          illustration="2"
          title="ظرفیت این دوره تکمیل شده است"
          description="در حال حاضر امکان ثبت‌نام جدید برای این دوره وجود ندارد."
        />
      ) : (
        <RegisterPanel
          tenantSlug={tenantSlug}
          refCode={ref}
          eventStartDate={event.startDate.toISOString().slice(0, 10)}
          eventEndDate={event.endDate.toISOString().slice(0, 10)}
          eventStartSlot={event.startSlot}
          eventEndSlot={event.endSlot}
        />
      )}
    </div>
  )
}
