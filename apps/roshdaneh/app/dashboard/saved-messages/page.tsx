'use client'

import { Card, CardContent } from '@atlas/ui'

export default function SavedMessagesPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">پیام‌های ذخیره‌شده</h1>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">پیام ذخیره‌شده‌ای نیست.</p>
        </CardContent>
      </Card>
    </div>
  )
}