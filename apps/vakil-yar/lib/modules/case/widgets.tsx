// پسوند .tsx چون JSX دارد — طبق docs/vakil-yar/architecture/MODULES.md
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent, Button, KeenIcon } from '@atlas/ui'
import type { ModuleWidget } from '../types'

function CaseWidget() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeenIcon icon="briefcase" className="text-base" />
          پرونده‌ها و جلسات دادگاه
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          پرونده‌های خود را مدیریت کنید، جلسات دادگاه را ثبت کنید و یادآوری پیامکی دریافت کنید.
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/cases">مشاهده‌ی پرونده‌ها</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export const caseWidgets: ModuleWidget[] = [
  { id: 'case-widget', title: 'پرونده‌ها', Component: CaseWidget },
]
