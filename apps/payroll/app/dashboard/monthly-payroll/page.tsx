// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keen-icon'
import { MonthlyPayrollList } from './components/monthly-payroll-list'
import { ImportPayrollSheet } from './components/import-payroll-sheet'

export default function MonthlyPayrollPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>حقوق ماهانه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              مدیریت و مشاهده حقوق ماهانه پرسنل
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <ImportPayrollSheet />
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <MonthlyPayrollList />
      </Container>
    </>
  )
}
