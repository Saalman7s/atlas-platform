// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx
import { Metadata } from 'next'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarBreadcrumbs, ToolbarActions } from '@atlas/ui'
import { MENU_SIDEBAR_BREADCRUMBS } from '@/config/menu.config'
import MonthlyPayrollList from './components/monthly-payroll-list'

export const metadata: Metadata = {
  title: 'حقوق ماهانه',
  description: 'مدیریت و مشاهده حقوق ماهانه پرسنل',
}

export default async function MonthlyPayrollPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarBreadcrumbs items={MENU_SIDEBAR_BREADCRUMBS} />
          </ToolbarHeading>
          <ToolbarActions></ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <MonthlyPayrollList />
      </Container>
    </>
  )
}
