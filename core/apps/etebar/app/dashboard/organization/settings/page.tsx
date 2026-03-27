import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { OrgSettingsForm } from './_components/org-settings-form'

export const metadata = { title: 'تنظیمات سازمان | اعتبار' }

export default async function OrgSettingsPage() {
  const user = await requireRole(['SUPER_ADMIN', 'ADMIN']).catch(() => null)
  if (!user) redirect('/dashboard')

  const orgId = user.organizationId
  if (!orgId) redirect('/dashboard/organizations')

  const org = await db.organization.findUnique({ where: { id: orgId } })
  if (!org) redirect('/dashboard/organizations')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تنظیمات سازمان</ToolbarTitle>
            <p className="text-sm text-muted-foreground">ویرایش اطلاعات سازمان {org.name}</p>
          </ToolbarHeading>
          <ToolbarActions />
        </Toolbar>
      </Container>
      <Container>
        <OrgSettingsForm org={org} />
      </Container>
    </>
  )
}
