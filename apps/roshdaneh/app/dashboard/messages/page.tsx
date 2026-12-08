'use client'

import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { MessageCircle, Bookmark } from 'lucide-react'

export default function MessagesPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">پیام‌ها</h1>
        <Link href="/dashboard/saved-messages">
          <Button variant="secondary" size="sm">
            <Bookmark className="h-4 w-4 ml-1" />
            ذخیره‌شده
          </Button>
        </Link>
      </div>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">گفت‌وگویی وجود ندارد.</p>
        </CardContent>
      </Card>
      <Link href="/dashboard/chat/demo">
        <Card className="hover:shadow-md">
          <CardContent className="flex items-center gap-3 p-4">
            <MessageCircle className="h-5 w-5 text-primary" />
            <span className="font-bold">گفت‌وگوی جدید</span>
          </CardContent>
        </Card>
      </Link>
    </div>
  )
}