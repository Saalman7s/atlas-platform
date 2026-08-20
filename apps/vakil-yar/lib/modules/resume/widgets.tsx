// پسوند .tsx چون JSX دارد — طبق docs/vakil-yar/architecture/MODULES.md
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent, Button, KeenIcon } from '@atlas/ui'
import type { ModuleWidget } from '../types'

function ResumeWidget() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeenIcon icon="profile-circle" className="text-base" />
          رزومه‌ی عمومی
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          صفحه‌ی عمومی و سئوشده‌ی خودتان را تکمیل کنید تا نامتان در گوگل پیدا شود.
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/resume">تکمیل رزومه</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export const resumeWidgets: ModuleWidget[] = [
  { id: 'resume-widget', title: 'رزومه‌ی عمومی', Component: ResumeWidget },
]
