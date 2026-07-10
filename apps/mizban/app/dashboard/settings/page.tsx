// Source: apps/mizban/app/dashboard/events/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireRole } from '@/lib/current-user'
import { Role } from '@/lib/db'
import { SettingsForm } from './_components/settings-form'

export const metadata = { title: 'تنظیمات' }

export default async function SettingsPage() {
  await requireRole([Role.ADMIN])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تنظیمات پایه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">اطلاعات مجموعه و ماژول‌های فعال را اینجا کانفیگ کنید</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <SettingsForm />
        </Suspense>
      </Container>
    </>
  )
}
