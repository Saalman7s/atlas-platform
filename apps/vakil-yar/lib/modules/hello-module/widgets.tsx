// پسوند .tsx (نه .ts طبق نمودار MODULES.md) چون JSX دارد — تنها اختلاف با ساختار مستندشده.
import { Card, CardHeader, CardTitle, CardContent } from '@atlas/ui'
import type { ModuleWidget } from '../types'

function HelloWidget() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>ویجت hello-module</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          این ویجت فقط با ثبت در registry نمایش داده می‌شود — حذف hello-module از
          registry هیچ فایل هسته‌ای دیگری را نمی‌شکند.
        </p>
      </CardContent>
    </Card>
  )
}

export const helloWidgets: ModuleWidget[] = [
  { id: 'hello-widget', title: 'خوش‌آمد', Component: HelloWidget },
]
