'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import { kClubs } from '@/lib/roshdaneh-catalog'
import {
  Users,
  MapPin,
  MessageSquare,
  UserPlus,
  Edit,
  Trash2,
  ChevronLeft,
  Send,
} from 'lucide-react'

interface Post {
  id: string
  author: string
  text: string
  date: string
}

const defaultMembers: Record<string, string[]> = {
  harakat: ['علی رضایی', 'فاطمه محمدی', 'حسین کریمی'],
  javanaha: ['مریم احمدی', 'زهرا حسینی'],
  basij_sisters: ['نرگس صادقی'],
}

const defaultUnits: Record<string, { id: string; title: string; kind: string; members: string[] }[]> = {
  harakat: [
    { id: 'u1', title: 'متربیان دورهٔ چهارم', kind: 'متربیان', members: ['علی رضایی', 'حسین کریمی'] },
    { id: 'u2', title: 'کارگروه فرهنگی', kind: 'کارگروه', members: ['فاطمه محمدی'] },
  ],
  javanaha: [{ id: 'u1', title: 'کلاس کتاب‌خوانی', kind: 'کلاس', members: ['مریم احمدی'] }],
  basij_sisters: [],
}

export default function ClubDetailPage() {
  const params = useParams<{ id: string }>()
  const club = kClubs.find((c) => c.id === params.id)

  const [joined, setJoined] = useState(club?.id === 'harakat')
  const [about, setAbout] = useState(club?.about || '')
  const [editingAbout, setEditingAbout] = useState(false)
  const [aboutDraft, setAboutDraft] = useState(club?.about || '')
  const [members, setMembers] = useState<string[]>(defaultMembers[params.id || ''] || [])
  const [posts, setPosts] = useState<Post[]>([])
  const [newPost, setNewPost] = useState('')
  const [newMember, setNewMember] = useState('')
  const [showAddMember, setShowAddMember] = useState(false)
  const [newUnitTitle, setNewUnitTitle] = useState('')
  const [showAddUnit, setShowAddUnit] = useState(false)
  const [units, setUnits] = useState(defaultUnits[params.id || ''] || [])

  if (!club) {
    return (
      <div className="p-6" dir="rtl">
        <p>باشگاه یافت نشد.</p>
        <Link href="/dashboard/roshdaneh/clubs" className="text-primary">
          بازگشت
        </Link>
      </div>
    )
  }

  const handleAddPost = () => {
    if (!newPost.trim()) return
    setPosts((p) => [
      { id: Date.now().toString(), author: 'شما', text: newPost.trim(), date: 'همین الان' },
      ...p,
    ])
    setNewPost('')
  }

  const handleAddMember = () => {
    if (!newMember.trim()) return
    setMembers((m) => [...m, newMember.trim()])
    setNewMember('')
    setShowAddMember(false)
  }

  const handleAddUnit = () => {
    if (!newUnitTitle.trim()) return
    setUnits((u) => [
      ...u,
      { id: `u-${Date.now()}`, title: newUnitTitle.trim(), kind: 'واحد', members: [] },
    ])
    setNewUnitTitle('')
    setShowAddUnit(false)
  }

  const saveAbout = () => {
    setAbout(aboutDraft)
    setEditingAbout(false)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/clubs" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">{club.name}</h1>
      </div>

      {/* Club Header */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl text-white font-bold text-2xl shrink-0"
              style={{ backgroundColor: club.color }}
            >
              {club.name.charAt(0)}
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-black">{club.name}</h2>
              <p className="text-sm text-muted-foreground">
                {club.city} • {members.length} عضو • {posts.length} پست
              </p>
              <div className="mt-2">
                {joined ? (
                  <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full">
                    عضو باشگاه
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">عضو نیستید</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={joined ? 'outline' : 'primary'}
              onClick={() => setJoined(!joined)}
            >
              {joined ? 'ترک باشگاه' : 'عضویت'}
            </Button>
            {joined && (
              <Button size="sm" variant="secondary" onClick={() => {}}>
                پست جدید
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">دربارهٔ باشگاه</h2>
            <Button size="sm" variant="ghost" onClick={() => setEditingAbout(!editingAbout)}>
              <Edit className="h-4 w-4" />
            </Button>
          </div>
          {editingAbout ? (
            <div className="space-y-2">
              <textarea
                className="w-full rounded-lg border border-border bg-background p-2 text-sm"
                rows={4}
                value={aboutDraft}
                onChange={(e) => setAboutDraft(e.target.value)}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={saveAbout}>
                  ذخیره
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditingAbout(false)
                    setAboutDraft(about)
                  }}
                >
                  انصراف
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground leading-7">{about}</p>
          )}
        </CardContent>
      </Card>

      {/* Members */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">اعضا ({members.length})</h2>
            <Button size="sm" variant="ghost" onClick={() => setShowAddMember(!showAddMember)}>
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>
          {showAddMember && (
            <div className="flex gap-2">
              <input
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="نام عضو جدید"
                value={newMember}
                onChange={(e) => setNewMember(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddMember()}
              />
              <Button size="sm" onClick={handleAddMember}>
                افزودن
              </Button>
            </div>
          )}
          <div className="space-y-2">
            {members.map((m, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 text-sm font-bold">
                  {m.charAt(0)}
                </div>
                <span className="flex-1 text-sm font-medium">{m}</span>
                <button
                  className="text-muted-foreground hover:text-red-500"
                  onClick={() => setMembers((mm) => mm.filter((_, idx) => idx !== i))}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {members.length === 0 && (
              <p className="text-sm text-muted-foreground">هنوز عضوی ثبت نشده.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Units */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">واحدها ({units.length})</h2>
            <Button size="sm" variant="ghost" onClick={() => setShowAddUnit(!showAddUnit)}>
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>
          {showAddUnit && (
            <div className="flex gap-2">
              <input
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="نام واحد جدید"
                value={newUnitTitle}
                onChange={(e) => setNewUnitTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddUnit()}
              />
              <Button size="sm" onClick={handleAddUnit}>
                ساخت
              </Button>
            </div>
          )}
          <div className="space-y-2">
            {units.map((u) => (
              <Link
                key={u.id}
                href={`/dashboard/roshdaneh/clubs/${club.id}/units/${u.id}`}
              >
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 cursor-pointer">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">{u.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {u.kind} • {u.members.length} عضو
                    </p>
                  </div>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
            ))}
            {units.length === 0 && (
              <p className="text-sm text-muted-foreground">واحدی ثبت نشده.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Posts */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h2 className="font-bold">پست‌های باشگاه</h2>
          {joined && (
            <div className="flex gap-2">
              <input
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="پست جدید..."
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddPost()}
              />
              <Button size="sm" onClick={handleAddPost}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          )}
          <div className="space-y-2">
            {posts.map((p) => (
              <div key={p.id} className="p-3 rounded-lg border border-border">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-bold">{p.author}</span>
                  <span className="text-xs text-muted-foreground">{p.date}</span>
                </div>
                <p className="text-sm">{p.text}</p>
              </div>
            ))}
            {posts.length === 0 && (
              <p className="text-sm text-muted-foreground">پستی ثبت نشده است.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Contact Institute */}
      {club.id === 'harakat' && (
        <Card>
          <CardContent className="p-4">
            <h2 className="font-bold mb-2">اعتکاف مؤسسه</h2>
            <p className="text-sm text-muted-foreground mb-3">
              سه روز خلوت، عبادت و هم‌سفرگی با متربیان حرکت • ظرفیت محدود
            </p>
            <Link href="/dashboard/roshdaneh/itekaf">
              <Button size="sm" variant="secondary">
                مشاهده اعتکاف
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Programs */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <h2 className="font-bold mb-2">اردوها و دوره‌های باشگاه</h2>
          {[
            { title: 'اردوی تربیتی بهار', kind: 'اردو', date: '۱۵ اسفند' },
            { title: 'دورهٔ مهارت مسئولیت‌پذیری', kind: 'دوره', date: 'از ۲۰ اسفند' },
          ].map((p, i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
              onClick={() => (window.location.href = '/dashboard/roshdaneh/programs')}
            >
              <div className="flex-1">
                <p className="text-sm font-bold">{p.title}</p>
                <p className="text-xs text-muted-foreground">
                  {p.kind} • {p.date}
                </p>
              </div>
              <ChevronLeft className="h-4 w-4 text-muted-foreground" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Challenges */}
      <Card>
        <CardContent className="p-4">
          <h2 className="font-bold mb-1">چالش‌های باشگاه</h2>
          <p className="text-sm text-muted-foreground">
            چالش‌های این باشگاه در بخش «چالش‌ها» فهرست شده‌اند.
          </p>
          <Link href="/dashboard/challenges" className="text-primary text-sm mt-2 inline-block">
            مشاهده چالش‌ها ←
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
