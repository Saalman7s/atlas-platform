'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Trophy, ChevronLeft, Flame, Users, Calendar, CheckCircle } from 'lucide-react'

interface Challenge {
  id: string
  title: string
  desc: string
  days: number
  participants: number
  joined: boolean
  progress: number
}

const initialChallenges: Challenge[] = [
  { id: '1', title: 'چالش ۳۰ روزهٔ مطالعه', desc: 'هر روز حداقل ۲۰ صفحه بخوانید', days: 30, participants: 45, joined: true, progress: 12 },
  { id: '2', title: 'چالش نماز اول وقت', desc: '۴۰ روز نماز را اول وقت بخوانید', days: 40, participants: 32, joined: false, progress: 0 },
  { id: '3', title: 'چالش ورزش روزانه', desc: 'هر روز ۳۰ دقیقه ورزش کنید', days: 21, participants: 28, joined: true, progress: 8 },
]

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState(initialChallenges)

  const join = (id: string) => {
    setChallenges((c) => c.map((x) => (x.id === id ? { ...x, joined: true, progress: 1 } : x)))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">چالش‌ها</h1>
      </div>

      <div className="space-y-3">
        {challenges.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10">
                  <Trophy className="h-6 w-6 text-amber-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold">{c.title}</h3>
                  <p className="text-sm text-muted-foreground">{c.desc}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> {c.days} روز
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" /> {c.participants} شرکت‌کننده
                </span>
                {c.joined && (
                  <span className="flex items-center gap-1 text-emerald-500">
                    <Flame className="h-3 w-3" /> {c.progress}/{c.days}
                  </span>
                )}
              </div>
              {c.joined && (
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-amber-500 h-2 rounded-full"
                    style={{ width: `${(c.progress / c.days) * 100}%` }}
                  />
                </div>
              )}
              <div className="flex gap-2">
                {c.joined ? (
                  <Button size="sm" className="flex-1">
                    <CheckCircle className="h-4 w-4 ml-1" /> ثبت پیشرفت
                  </Button>
                ) : (
                  <Button size="sm" className="flex-1" onClick={() => join(c.id)}>
                    شرکت در چالش
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
