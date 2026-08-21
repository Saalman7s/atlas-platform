import { notFound } from 'next/navigation'
import { Container, Toolbar, ToolbarHeading, ToolbarTitle, Badge } from '@atlas/ui'
import { requireAuth, requireTenant, can } from '@/lib/current-user'
import { getCaseDetail } from '@/lib/case/case-service'
import { caseStatusBadgeVariant, caseStatusLabels, caseTypeLabels } from '@/lib/case/labels'
import { CaseSessionsPanel } from './components/case-sessions-panel'
import { CaseFinancePanel } from './components/case-finance-panel'

export default async function CaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth()
  const { user, tenantId } = await requireTenant()
  const { id } = await params

  const [record, canFinance] = await Promise.all([
    getCaseDetail(user, tenantId, id).catch((e) => {
      if (e instanceof Error && (e.message === 'NOT_FOUND' || e.message === 'FORBIDDEN')) return null
      throw e
    }),
    can(user, 'finance.simple.manage'),
  ])

  if (!record) notFound()

  const isOwnerOrSupervisor =
    (await can(user, 'case.view.office')) ||
    ((await can(user, 'case.manage.own')) && record.ownerMembershipId === user.membershipId)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>{record.caseNumber} — {record.subject}</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="py-5 space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge variant={caseStatusBadgeVariant[record.status]}>{caseStatusLabels[record.status]}</Badge>
          <Badge variant="secondary">{caseTypeLabels[record.caseType]}</Badge>
          {record.court && <Badge variant="outline">دادگاه: {record.court}</Badge>}
          {record.branch && <Badge variant="outline">شعبه: {record.branch}</Badge>}
          {record.opposingParty && <Badge variant="outline">طرف مقابل: {record.opposingParty}</Badge>}
        </div>

        <div className="text-sm text-muted-foreground space-y-1">
          <div>مالک پرونده: {record.ownerMembership.user.fullName}</div>
          {record.assignedMembership && <div>تخصیص به: {record.assignedMembership.user.fullName}</div>}
          {record.client && <div>موکل: {record.client.fullName} {record.client.mobile ? `(${record.client.mobile})` : ''}</div>}
        </div>

        <CaseSessionsPanel caseId={record.id} initialSessions={record.courtSessions} canManage={isOwnerOrSupervisor} />

        {canFinance && (
          <CaseFinancePanel caseId={record.id} initialTransactions={record.transactions} />
        )}
      </Container>
    </>
  )
}
