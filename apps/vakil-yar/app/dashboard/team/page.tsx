// تعریف کارآموز + لیست تیم — بخشی از «ردپای» ماژول lib/modules/case (رجوع به MODULES.md).
import { requireAuth, requireTenantPage, requireCapability } from '@/lib/current-user'
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { listTrainees } from '@/lib/team/team-service'
import { TeamPanel } from './components/team-panel'

export default async function TeamPage() {
  await requireAuth()
  const { user, tenantId } = await requireTenantPage()
  await requireCapability('trainee.manage')

  const trainees = await listTrainees(user, tenantId)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تیم — کارآموزها</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="py-5">
        <TeamPanel
          initialTrainees={trainees.map((t) => ({
            membershipId: t.id,
            fullName: t.user.fullName,
            mobile: t.user.mobile,
          }))}
        />
      </Container>
    </>
  )
}
