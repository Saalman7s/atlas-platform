import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { NotificationsFilters } from './_components/notifications-filters'
import { NotificationsTable } from './_components/notifications-table'

export default async function NotificationsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/login')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>اعلان‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت اعلان‌ها و رویدادهای اخیر سامانه</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <a href="/dashboard/settings">تنظیمات اعلان</a>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container className="space-y-5">
        <NotificationsFilters />
        <NotificationsTable />
      </Container>
    </>
  )
}
