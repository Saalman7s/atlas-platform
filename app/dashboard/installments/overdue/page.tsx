import { Badge } from '@/components/ui/badge'
import { InstallmentsTable } from '../_components/installments-table'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'

export const metadata = { title: 'اقساط معوق | اعتبار' }

export default function OverdueInstallmentsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>
              <span className="flex items-center gap-2">
                اقساط معوق
                <Badge variant="destructive">معوق</Badge>
              </span>
            </ToolbarTitle>
            <p className="text-sm text-muted-foreground">اقساطی که از سررسید آنها گذشته و هنوز پرداخت نشده‌اند</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <InstallmentsTable overdueOnly />
      </Container>
    </>
  )
}
