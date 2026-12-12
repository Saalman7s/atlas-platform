// Source: apps/mizban/app/hosting/register/[tenantSlug]/page.tsx
import { notFound } from 'next/navigation'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { db } from '@/bonyad/lib/hosting/db'
import { findTenantBySlug } from '@/bonyad/lib/hosting/services/tenant-service'
import { SurveyPanel } from './_components/survey-panel'

export const metadata = { title: 'نظرسنجی' }

interface PageProps {
  params: Promise<{ tenantSlug: string }>
  searchParams: Promise<{ ref?: string; event?: string }>
}

export default async function SurveyPage({ params, searchParams }: PageProps) {
  const { tenantSlug } = await params
  const { ref, event } = await searchParams
  const tenant = await findTenantBySlug(tenantSlug)
  if (!tenant || !tenant.active) notFound()

  const settings = await db.tenantSettings.findUnique({ where: { tenantId: tenant.id } })

  return (
    <div className="space-y-5">
      <p className="text-center text-sm text-muted-foreground -mt-2">{tenant.name}</p>
      {settings?.enableSurvey ? (
        <SurveyPanel tenantSlug={tenantSlug} refCode={ref} eventSlug={event} />
      ) : (
        <Alert variant="warning">
          <AlertTitle>نظرسنجی فعال نیست</AlertTitle>
          <AlertDescription>در حال حاضر نظرسنجی برای این مجموعه فعال نیست.</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
