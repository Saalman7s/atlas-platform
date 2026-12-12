'use client'

import { Card, CardContent, Input } from '@atlas/ui'
import { Search } from 'lucide-react'

export default function UserSearchPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">جستجوی کاربران</h1>
      <div className="flex gap-2">
        <Input placeholder="نام یا نام کاربری..." className="flex-1" />
        <Search className="h-5 w-5 mt-2 text-muted-foreground" />
      </div>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">کاربری یافت نشد.</p>
        </CardContent>
      </Card>
    </div>
  )
}