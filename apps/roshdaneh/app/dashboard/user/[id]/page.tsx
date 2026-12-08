'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { User } from 'lucide-react'

export default function UserProfilePage() {
  const params = useParams<{ id: string }>()
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">←</Link>
        <h1 className="text-xl font-black">کاربر {params.id}</h1>
      </div>
      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <User className="h-8 w-8 text-muted-foreground" />
          </div>
          <div>
            <p className="font-bold">نام کاربر</p>
            <p className="text-sm text-muted-foreground">بیوگرافی</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}