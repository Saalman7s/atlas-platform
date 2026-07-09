import { Suspense } from 'react'
import { InstallmentsFilters } from '../_components/installments-filters'
import { InstallmentsTable } from '../_components/installments-table'
import { Skeleton } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'

export const metadata = { title: 'اقساط معوق | اعتبار' }

export default function OverdueInstallmentsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>
              <span className="flex items-center gap-2">اقساط معوق <Badge variant="destructive">معوق</Badge></span>
            </ToolbarTitle>
            <p className="text-sm text-muted-foreground">اقساطی که از سررسید آنها گذشته و هنوز پرداخت نشده‌اند</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
            <Suspense fallback={<div className="space-y-3 mt-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>}>
              <InstallmentsTable overdueOnly />
            </Suspense>
        </div>
      </Container>
    </>
  )
}
