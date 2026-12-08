import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireRole } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'
import { SurveyResultsView } from './_components/survey-results-view'

export const metadata = { title: 'نظرسنجی' }

export default async function SurveyPage() {
  await requireRole([Role.ADMIN])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>نظرسنجی</ToolbarTitle>
            <p className="text-sm text-muted-foreground">نتایج نظرسنجی میهمانان به تفکیک دوره</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <SurveyResultsView />
        </Suspense>
      </Container>
    </>
  )
}
