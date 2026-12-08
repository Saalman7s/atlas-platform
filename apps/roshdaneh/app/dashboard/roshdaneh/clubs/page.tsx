'use client'

import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { kClubs } from '@/lib/roshdaneh-catalog'

export default function ClubsPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">باشگاه‌ها</h1>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground leading-7">
            هر باشگاه یک فضای اختصاصی برای مجموعه، کلاس‌ها و اعضا. عضو شو تا
            فعالیت‌ها، اردوها، چالش‌ها و پست‌های آن را ببینی.
          </p>
        </CardContent>
      </Card>
      <div className="space-y-3">
        {kClubs.map((c) => (
          <Link key={c.id} href={`/dashboard/roshdaneh/clubs/${c.id}`}>
            <Card className="transition-all hover:shadow-md hover:border-primary/30">
              <CardContent className="flex items-center gap-4 p-4">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl text-white font-bold text-lg"
                  style={{ backgroundColor: c.color }}
                >
                  {c.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold">{c.name}</h3>
                  <p className="text-sm text-muted-foreground truncate">{c.about}</p>
                  <p className="text-xs text-muted-foreground mt-1">{c.city}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}