'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { kClubs } from '@/lib/roshdaneh-catalog'
import { Users, MapPin, MessageSquare, UserPlus, ChevronLeft } from 'lucide-react'

interface ClubState {
  joined: boolean
  members: string[]
  posts: { id: string; author: string; text: string; date: string }[]
  about: string
}

const defaultState: Record<string, ClubState> = {}
kClubs.forEach((c) => {
  defaultState[c.id] = {
    joined: c.id === 'harakat',
    members:
      c.id === 'harakat'
        ? ['علی رضایی', 'فاطمه محمدی', 'حسین کریمی']
        : c.id === 'javanaha'
          ? ['مریم احمدی', 'زهرا حسینی']
          : ['نرگس صادقی'],
    posts: [],
    about: c.about,
  }
})

export default function ClubsPage() {
  const [states, setStates] = useState<Record<string, ClubState>>(defaultState)

  const toggleJoin = (id: string) => {
    setStates((prev) => ({
      ...prev,
      [id]: { ...prev[id], joined: !prev[id].joined },
    }))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">باشگاه‌ها</h1>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground leading-7">
            هر باشگاه یک فضای اختصاصی برای مجموعه، اعضا و برنامه‌هاست. عضو شو
            تا فعالیت‌ها، اردوها، چالش‌ها و پست‌های آن را ببینی و خودت هم پست
            بگذاری.
          </p>
        </CardContent>
      </Card>
      <div className="space-y-3">
        {kClubs.map((c) => {
          const st = states[c.id]
          return (
            <Card
              key={c.id}
              className="transition-all hover:shadow-md hover:border-primary/30"
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-xl text-white font-bold text-xl shrink-0"
                    style={{ backgroundColor: c.color }}
                  >
                    {c.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold">{c.name}</h3>
                      {st.joined && (
                        <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          عضو
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {st.about}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {c.city}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" /> {st.members.length} عضو
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" /> {st.posts.length}{' '}
                        پست
                      </span>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button
                        size="sm"
                        variant={st.joined ? 'outline' : 'primary'}
                        onClick={() => toggleJoin(c.id)}
                      >
                        {st.joined ? 'ترک باشگاه' : 'عضویت'}
                      </Button>
                      <Link href={`/dashboard/roshdaneh/clubs/${c.id}`}>
                        <Button size="sm" variant="secondary">
                          مشاهده
                          <ChevronLeft className="h-3 w-3 mr-1" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}