// Source: vendor/metronic/.../account/members/team-info/content.tsx (چیدمان ۲ ستونی جزئیات تیم)
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { requireAuth } from '@/bonyad/lib/hosting/current-user'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getGroupDetail } from '@/bonyad/lib/hosting/services/group-service'
import { GroupSupervisorCard } from './_components/group-supervisor-card'
import { GroupMembersTable } from './_components/group-members-table'
import { GroupVehiclesCard } from './_components/group-vehicles-card'
import { GroupDepositsCard } from './_components/group-deposits-card'
import { GroupDetailActions } from './_components/group-detail-actions'
import { GroupScheduleCard } from './_components/group-schedule-card'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const user = await requireAuth()
  const { id } = await params
  if (!user.tenantId) return { title: 'گروه' }

  const event = await getActiveEvent(user.tenantId)
  if (!event) return { title: 'گروه' }

  const group = await getGroupDetail(user.tenantId, event.id, id)
  return { title: group ? `گروه شماره ${group.code}` : 'گروه' }
}

export default async function GroupDetailPage({ params }: PageProps) {
  const user = await requireAuth()
  const { id } = await params
  if (!user.tenantId) notFound()

  const event = await getActiveEvent(user.tenantId)
  if (!event) notFound()

  const group = await getGroupDetail(user.tenantId, event.id, id)
  if (!group) notFound()

  const members = group.members.filter((m) => !m.isSupervisor)
  const hasAdmitted = group.supervisor?.status === 'ADMITTED' || members.some((m) => m.status === 'ADMITTED')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>گروه شماره {group.code}</ToolbarTitle>
            <p className="text-sm text-secondary-foreground">جزئیات گروه، اعضا و وسایل نقلیه</p>
          </ToolbarHeading>
          <ToolbarActions>
            <GroupDetailActions groupId={group.id} hasAdmitted={hasAdmitted} />
            <Link href="/dashboard/hosting/guests">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت به فهرست میهمانان
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
          <div className="col-span-1 xl:col-span-2">
            <div className="flex flex-col gap-5 lg:gap-7.5">
              {group.supervisor && <GroupSupervisorCard groupId={group.id} supervisor={group.supervisor} />}
              <GroupMembersTable groupId={group.id} members={members} />
            </div>
          </div>
          <div className="col-span-1">
            <div className="flex flex-col gap-5 lg:gap-7.5">
              <GroupScheduleCard
                groupId={group.id}
                schedule={{ entryDate: group.entryDate, entrySlot: group.entrySlot, exitDate: group.exitDate, exitSlot: group.exitSlot }}
                eventStartDate={event.startDate.toISOString().slice(0, 10)}
                eventEndDate={event.endDate.toISOString().slice(0, 10)}
                eventStartSlot={event.startSlot}
                eventEndSlot={event.endSlot}
              />
              <GroupVehiclesCard groupId={group.id} vehicles={group.vehicles} />
              <GroupDepositsCard groupId={group.id} />
            </div>
          </div>
        </div>
      </Container>
    </>
  )
}
