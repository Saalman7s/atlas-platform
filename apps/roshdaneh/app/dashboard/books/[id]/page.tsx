'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { BookOpen } from 'lucide-react'

export default function BookDetailPage() {
  const params = useParams<{ id: string }>()
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          ←
        </Link>
        <h1 className="text-xl font-black">کتاب {params.id}</h1>
      </div>
      <Card>
        <CardContent className="flex gap-4 p-4">
          <div className="flex h-32 w-24 items-center justify-center rounded-lg bg-muted">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
          </div>
          <div className="flex-1 space-y-2">
            <h2 className="font-bold">عنوان کتاب</h2>
            <p className="text-sm text-muted-foreground">نویسنده</p>
            <p className="text-sm text-muted-foreground leading-7">
              توضیحات کتاب در اینجا نمایش داده می‌شود.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}