import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/current-user'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { LogsList } from './_components/logs-list'

export const metadata = { title: 'لاگ فعالیت‌ها | اعتبار' }

export default async function LogsPage() {
  const user = await currentUser()
  if (!user || user.role !== 'SUPER_ADMIN') redirect('/dashboard')
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>لاگ فعالیت‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">سابقه تمام رویدادهای سامانه</p>
          </ToolbarHeading>
          <ToolbarActions />
        </Toolbar>
      </Container>
      <Container><LogsList /></Container>
    </>
  )
}
