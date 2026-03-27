import { Role } from '@etebar/database'
import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/current-user'
import { getSettingsByGroup } from '@/lib/settings/get-settings'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { SettingsTabs } from './_components/settings-tabs'

export default async function SettingsPage() {
  const user = await currentUser()
  if (!user) redirect('/login')
  const allowedRoles: Role[] = [Role.SUPER_ADMIN, Role.ADMIN]
  if (!allowedRoles.includes(user.role)) redirect('/dashboard')

  const groups = await getSettingsByGroup()

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تنظیمات سیستم</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت تنظیمات عمومی، اعتبارات، اعلان‌ها و ظاهر</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <SettingsTabs groups={groups} />
      </Container>
    </>
  )
}
