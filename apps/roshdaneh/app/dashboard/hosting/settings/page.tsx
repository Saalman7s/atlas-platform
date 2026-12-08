// Source: apps/mizban/app/dashboard/events/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireRole } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'
import { SettingsTabs } from './_components/settings-tabs'

export const metadata = { title: 'تنظیمات' }

export default async function SettingsPage() {
  await requireRole([Role.ADMIN])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تنظیمات</ToolbarTitle>
            <p className="text-sm text-muted-foreground">اطلاعات مجموعه، پیامک و نظرسنجی را اینجا کانفیگ کنید</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <SettingsTabs />
        </Suspense>
      </Container>
    </>
  )
}
