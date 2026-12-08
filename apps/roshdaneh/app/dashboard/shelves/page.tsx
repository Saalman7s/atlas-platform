'use client'

import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'

export default function ShelvesPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">قفسه‌ها</h1>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">قفسه‌ای وجود ندارد.</p>
        </CardContent>
      </Card>
      <Link href="/dashboard/shelves/demo">
        <Card className="hover:shadow-md">
          <CardContent className="p-4">
            <p className="font-bold">قفسهٔ نمونه</p>
          </CardContent>
        </Card>
      </Link>
    </div>
  )
}