'use client'
import { Card, CardContent } from '@atlas/ui'
export default function PrivacySecurityPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">حریم خصوصی و امنیت</h1>
      <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">تنظیمات حریم خصوصی.</p></CardContent></Card>
    </div>
  )
}