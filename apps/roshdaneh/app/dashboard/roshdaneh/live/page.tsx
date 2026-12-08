'use client'

import { Card, CardContent, Button } from '@atlas/ui'
import { kLiveSessions } from '@/lib/roshdaneh-catalog'

export default function LivePage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">پخش زنده</h1>
      <div className="space-y-3">
        {kLiveSessions.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{s.title}</h3>
                {s.live && (
                  <span className="text-xs font-bold text-red-500">● زنده</span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{s.club}</p>
              <p className="text-xs text-muted-foreground">
                {s.host} • {s.startsAt}
              </p>
              {s.viewers > 0 && (
                <p className="text-xs text-muted-foreground">
                  {s.viewers} بیننده
                </p>
              )}
              <Button variant="secondary" size="sm">
                {s.live ? 'ورود به جلسه' : 'مشاهده'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}