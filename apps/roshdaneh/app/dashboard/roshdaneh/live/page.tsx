'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { kLiveSessions } from '@/lib/roshdaneh-catalog'
import { Radio, ChevronLeft, Play, Pause } from 'lucide-react'

export default function LivePage() {
  const [playing, setPlaying] = useState<string | null>(null)

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">پخش زنده</h1>
      </div>
      <div className="space-y-3">
        {kLiveSessions.map((s) => (
          <Card key={s.id} className={s.live ? 'border-red-500/30' : ''}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{s.title}</h3>
                {s.live && (
                  <span className="text-xs font-bold text-red-500 flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    زنده
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{s.club}</p>
              <p className="text-xs text-muted-foreground">
                {s.host} • {s.startsAt}
              </p>
              {s.viewers > 0 && (
                <p className="text-xs text-muted-foreground">{s.viewers} بیننده</p>
              )}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={s.live ? 'primary' : 'secondary'}
                  onClick={() => setPlaying(playing === s.id ? null : s.id)}
                >
                  {playing === s.id ? (
                    <>
                      <Pause className="h-3 w-3 ml-1" /> توقف
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 ml-1" /> {s.live ? 'ورود به جلسه' : 'مشاهده'}
                    </>
                  )}
                </Button>
                {!s.live && (
                  <Button size="sm" variant="outline">
                    آرشیو
                  </Button>
                )}
              </div>
              {playing === s.id && (
                <div className="mt-2 p-4 rounded-lg bg-muted/50 text-center">
                  <Radio className="h-8 w-8 mx-auto text-red-500 mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {s.live ? 'در حال پخش زنده...' : 'در حال پخش آرشیو...'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
