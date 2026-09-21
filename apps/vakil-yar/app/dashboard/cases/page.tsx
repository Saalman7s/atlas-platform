// پرونده‌ها — این فایل جزو «ردپای» ماژول lib/modules/case است (رجوع به MODULES.md نکته‌ی
// «صفحه‌ی Next.js ماژول کجا زندگی می‌کند؟»). منطق واقعی در lib/case/case-service.ts است.
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireAuth, requireTenantPage, can } from '@/lib/current-user'
import { listCasesForUser } from '@/lib/case/case-service'
import { listClientsForTenant } from '@/lib/case/client-service'
import { listTrainees } from '@/lib/team/team-service'
import { CaseListPanel } from './components/case-list-panel'

export default async function CasesPage() {
  await requireAuth()
  const { user, tenantId } = await requireTenantPage()

  const [cases, canCreate, canAssign, trainees, clients] = await Promise.all([
    listCasesForUser(user, tenantId),
    can(user, 'case.manage.own').then((own) => own || can(user, 'case.assign')),
    can(user, 'case.assign'),
    can(user, 'case.assign').then((yes) => (yes ? listTrainees(user, tenantId) : [])),
    listClientsForTenant(tenantId),
  ])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>پرونده‌ها</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="py-5">
        <CaseListPanel
          initialCases={cases}
          canCreate={canCreate}
          canAssign={canAssign}
          trainees={trainees.map((t) => ({ id: t.id, fullName: t.user.fullName }))}
          clients={clients.map((c) => ({ id: c.id, fullName: c.fullName, mobile: c.mobile }))}
        />
      </Container>
    </>
  )
}
