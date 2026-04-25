// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx
import { Metadata } from 'next'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarBreadcrumbs, ToolbarActions } from '@/components/common/toolbar'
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
            <ToolbarBreadcrumbs />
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
