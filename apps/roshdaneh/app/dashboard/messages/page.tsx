'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import {
  MessageSquare,
  Search,
  Edit,
  Bookmark,
  Users,
  Megaphone,
  ChevronLeft,
  Send,
  Building2,
} from 'lucide-react'

interface Conversation {
  id: string
  name: string
  lastMessage: string
  time: string
  unread: number
  isMine: boolean
}

interface Room {
  id: string
  title: string
  kind: 'group' | 'channel' | 'institution'
  lastMessage: string
  members: number
  unread: number
  time: string
}

const conversations: Conversation[] = [
  { id: '1', name: 'علی رضایی', lastMessage: 'سلام، کتاب رو خوندی؟', time: '۱۰:۳۰', unread: 2, isMine: false },
  { id: '2', name: 'فاطمه محمدی', lastMessage: 'بله، فردا می‌آم', time: 'دیروز', unread: 0, isMine: true },
  { id: '3', name: 'حسین کریمی', lastMessage: 'پیام حذف شد', time: '۲ روز پیش', unread: 0, isMine: false },
]

const rooms: Room[] = [
  { id: 'r1', title: 'حلقهٔ مطالعاتی حرکت', kind: 'group', lastMessage: 'جلسهٔ فردا ساعت ۱۸', members: 12, unread: 3, time: '۱ ساعت پیش' },
  { id: 'r2', title: 'کانال اطلاعیه‌ها', kind: 'channel', lastMessage: 'اطلاعیهٔ جدید', members: 45, unread: 1, time: '۳ ساعت پیش' },
  { id: 'r3', title: 'صندوق پیام مؤسسه', kind: 'institution', lastMessage: 'پیام جدید', members: 8, unread: 0, time: 'دیروز' },
]

const tabs = ['همه', 'شخصی', 'گروه‌ها', 'کانال‌ها', 'مؤسسات']

export default function MessagesPage() {
  const [activeTab, setActiveTab] = useState(0)
  const [search, setSearch] = useState('')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loadingConvs, setLoadingConvs] = useState(true)

  useEffect(() => {
    fetch('/api/messages')
      .then((r) => r.json())
      .then((d) => {
        const list = (d.conversations || []).map((c: any) => ({
          id: c.id, name: c.name, lastMessage: c.lastMessage, time: c.time,
          unread: c.unread ?? 0, isMine: false,
        }))
        setConversations(list)
      })
      .catch(() => {})
      .finally(() => setLoadingConvs(false))
  }, [])

  const roomIcon = (kind: string) => {
    if (kind === 'channel') return Megaphone
    if (kind === 'institution') return Building2
    return Users
  }

  const filteredConvs = conversations.filter((c) => c.name.includes(search))
  const filteredRooms = rooms.filter((r) => r.title.includes(search))

  const showConvs = activeTab === 0 || activeTab === 1
  const showGroups = activeTab === 0 || activeTab === 2
  const showChannels = activeTab === 0 || activeTab === 3
  const showInstitutions = activeTab === 0 || activeTab === 4

  const totalUnread = conversations.reduce((s, c) => s + c.unread, 0) + rooms.reduce((s, r) => s + r.unread, 0)

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">پیام‌ها</h1>
      </div>

      {/* Header */}
      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <MessageSquare className="h-7 w-7 text-cyan-500" />
          <div className="flex-1">
            <p className="font-bold">پیام‌رسان رشدانه</p>
            <p className="text-xs text-muted-foreground">گفتگوی شخصی، گروه، کانال و صندوق پیام مؤسسات</p>
          </div>
          <Link href="/dashboard/saved-messages">
            <Button size="sm" variant="ghost">
              <Bookmark className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/dashboard/users/search">
            <Button size="sm" variant="ghost">
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Search */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm"
          placeholder="جستجو..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((t, i) => (
          <button
            key={t}
            onClick={() => setActiveTab(i)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === i
                ? 'bg-emerald-500 text-white'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {t}
            {i === 0 && totalUnread > 0 && (
              <span className="mr-1 text-xs">({totalUnread})</span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="space-y-2">
        {showConvs &&
          filteredConvs.map((c) => (
            <Link key={c.id} href={`/dashboard/chat/${c.id}`}>
              <Card className="cursor-pointer hover:shadow-md">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary text-lg font-bold">
                    {c.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {c.unread > 0 && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                      <p className={`font-bold truncate ${c.unread > 0 ? 'text-foreground' : ''}`}>
                        {c.name}
                      </p>
                    </div>
                    <p className={`text-sm truncate ${c.unread > 0 ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {c.isMine && <span className="text-xs">✓ </span>}
                      {c.lastMessage}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-xs text-muted-foreground">{c.time}</span>
                    {c.unread > 0 && (
                      <span className="text-xs font-bold bg-amber-500 text-white px-2 py-0.5 rounded-full">
                        {c.unread}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}

        {showGroups &&
          filteredRooms
            .filter((r) => r.kind === 'group')
            .map((r) => (
              <Link key={r.id} href={`/dashboard/room/${r.id}`}>
                <Card className="cursor-pointer hover:shadow-md">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {r.unread > 0 && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                        <p className="font-bold truncate">{r.title}</p>
                        <span className="text-xs text-muted-foreground">گروه</span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{r.lastMessage}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs text-muted-foreground">{r.time}</span>
                      {r.unread > 0 ? (
                        <span className="text-xs font-bold bg-amber-500 text-white px-2 py-0.5 rounded-full">
                          {r.unread}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">{r.members} عضو</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}

        {showChannels &&
          filteredRooms
            .filter((r) => r.kind === 'channel')
            .map((r) => (
              <Link key={r.id} href={`/dashboard/room/${r.id}`}>
                <Card className="cursor-pointer hover:shadow-md">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500">
                      <Megaphone className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {r.unread > 0 && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                        <p className="font-bold truncate">{r.title}</p>
                        <span className="text-xs text-muted-foreground">کانال</span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{r.lastMessage}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs text-muted-foreground">{r.time}</span>
                      {r.unread > 0 && (
                        <span className="text-xs font-bold bg-amber-500 text-white px-2 py-0.5 rounded-full">
                          {r.unread}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}

        {showInstitutions &&
          filteredRooms
            .filter((r) => r.kind === 'institution')
            .map((r) => (
              <Link key={r.id} href={`/dashboard/room/${r.id}`}>
                <Card className="cursor-pointer hover:shadow-md">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500">
                      <Building2 className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate">{r.title}</p>
                      <p className="text-sm text-muted-foreground truncate">{r.lastMessage}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs text-muted-foreground">{r.time}</span>
                      {r.unread > 0 && (
                        <span className="text-xs font-bold bg-amber-500 text-white px-2 py-0.5 rounded-full">
                          {r.unread}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}

        {/* Institution cards */}
        {activeTab === 4 && (
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground mb-3">
                برای پیام‌دادن به یک مؤسسه یا باشگاه، صندوق پیام آن را باز کن.
              </p>
              {['مؤسسه تربیتی حرکت', 'ادبستان جوانه‌ها'].map((name, i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">{name}</p>
                    <p className="text-xs text-muted-foreground">صندوق پیام مؤسسه</p>
                  </div>
                  <Button size="sm" variant="secondary">
                    باز کردن
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {filteredConvs.length === 0 && filteredRooms.length === 0 && activeTab !== 4 && (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              هنوز گفتگویی نداری. از «گفتگوی تازه» شروع کن.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

