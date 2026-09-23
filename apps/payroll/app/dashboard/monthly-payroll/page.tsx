// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx
import { Metadata } from 'next'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import MonthlyPayrollList from './components/monthly-payroll-list'
import { CreatePayrollButton } from './components/create-payroll-button'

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
            <ToolbarTitle>حقوق ماهانه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              لیست‌های حقوق هر ماه و وضعیت نهایی‌شدن آن‌ها
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <CreatePayrollButton />
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <MonthlyPayrollList />
      </Container>
    </>
  )
}
