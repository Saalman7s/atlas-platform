'use client'

import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { toast } from 'sonner'

/** بلوک نمایش متن چندخطی قابل کپی — برای پیام‌های اشتراک‌گذاری در شبکه‌های اجتماعی */
export function CopyTextBlock({ title, text }: { title: string; text: string }) {
  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>{title}</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent className="space-y-2">
        <Textarea readOnly rows={4} value={text} onClick={(e) => e.currentTarget.select()} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            navigator.clipboard.writeText(text)
            toast.success('متن کپی شد')
          }}
        >
          کپی متن
        </Button>
      </CardContent>
    </Card>
  )
}
