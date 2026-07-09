import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import Link from 'next/link'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { CreditForm } from '../_components/credit-form'

export const metadata = { title: 'اعتبار جدید | سامانه مدیریت اعتبارات' }

export default function NewCreditPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>اعتبار جدید</ToolbarTitle>
            <p className="text-sm text-muted-foreground">تخصیص اعتبار جدید برای پرسنل</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/credits"><Button variant="outline" size="sm"><KeenIcon icon="arrow-right" className="me-1.5" />بازگشت</Button></Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container><CreditForm /></Container>
    </>
  )
}
