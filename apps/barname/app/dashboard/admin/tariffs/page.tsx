// Source: apps/etebar/app/dashboard/suppliers/page.tsx:11-48
import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { Button, KeenIcon, Skeleton, Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { TariffsTable } from './_components/tariffs-table'
import type { Role } from '@prisma/barname-client'

export default async function TariffsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت تعرفه‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">تعرفه حمل بر اساس مسیر مبدأ-مقصد</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/admin/tariffs/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2" />
                افزودن تعرفه
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
          <TariffsTable />
        </Suspense>
      </Container>
    </>
  )
}
