import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import Link from 'next/link'
import { ContractForm } from '../_components/contract-form'

export const metadata = { title: 'قرارداد جدید | اعتبار' }

export default function NewContractPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>قرارداد جدید</ToolbarTitle>
            <p className="text-sm text-muted-foreground">ثبت قرارداد جدید با فروشگاه</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/contracts">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <ContractForm />
      </Container>
    </>
  )
}
