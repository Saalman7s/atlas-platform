// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx

import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { ImportLogsList } from './_components/import-logs-list'

export const metadata = { title: 'لاگ ورودی‌های دسته‌ای | اعتبار' }

export default function ImportLogsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>لاگ ورودی‌های دسته‌ای</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              سابقه ورود دسته‌ای پرسنل، اعتبارات، فروشگاه‌ها و هزینه‌ها
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <ImportLogsList />
      </Container>
    </>
  )
}
