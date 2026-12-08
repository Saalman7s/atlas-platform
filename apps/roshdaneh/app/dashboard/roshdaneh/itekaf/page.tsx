'use client'

import { Card, CardContent, Button } from '@atlas/ui'

export default function ItekafPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">اعتكاف</h1>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground leading-7">
            ثبت‌نام در برنامهٔ اعتکاف رشدانه+.
          </p>
        </CardContent>
      </Card>
      <Button className="w-full">ثبت‌نام در اعتکاف</Button>
    </div>
  )
}