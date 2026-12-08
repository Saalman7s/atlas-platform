'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Ban, ChevronLeft, UserX, Unlock } from 'lucide-react'

interface BlockedUser {
  id: string
  name: string
  username: string
  date: string
}

const initialBlocked: BlockedUser[] = [
  { id: '1', name: 'کاربر مسدود ۱', username: 'blocked1', date: '۱۰ تیر' },
  { id: '2', name: 'کاربر مسدود ۲', username: 'blocked2', date: '۵ تیر' },
]

export default function BlockedPage() {
  const [blocked, setBlocked] = useState(initialBlocked)

  const unblock = (id: string) => {
    setBlocked((b) => b.filter((x) => x.id !== id))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">کاربران مسدود</h1>
      </div>

      {blocked.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            هیچ کاربری مسدود نشده است.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {blocked.map((u) => (
            <Card key={u.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/10">
                  <UserX className="h-5 w-5 text-red-500" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">{u.name}</p>
                  <p className="text-xs text-muted-foreground">
                    @{u.username} • {u.date}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => unblock(u.id)}>
                  <Unlock className="h-4 w-4 ml-1" /> رفع مسدودی
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
