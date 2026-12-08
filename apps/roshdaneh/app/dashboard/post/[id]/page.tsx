'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'

export default function PostPage() {
  const params = useParams<{ id: string }>()
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">←</Link>
        <h1 className="text-xl font-black">پست {params.id}</h1>
      </div>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground leading-7">
            محتوای پست در اینجا نمایش داده می‌شود.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}