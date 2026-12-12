// Source: apps/mizban/app/dashboard/events/page.tsx
import { requireRole } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'
import { ReportView } from './_components/report-view'

export const metadata = { title: 'گزارش دوره' }

interface PageProps {
  params: Promise<{ eventId: string }>
}

export default async function ReportDetailPage({ params }: PageProps) {
  await requireRole([Role.ADMIN])
  const { eventId } = await params

  return <ReportView eventId={eventId} />
}
