'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import {
  User,
  Settings,
  BookOpen,
  Trophy,
  Star,
  ChevronLeft,
  Edit3,
  Camera,
  Award,
  Users,
  Loader2,
} from 'lucide-react'

interface UserProfile {
  id: string
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  _count: { posts: number; followers: number; following: number }
}

const badges = [
  { name: 'خوانندهٔ فعال', icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  { name: 'شرکت‌کننده', icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { name: 'ستارهٔ رشد', icon: Star, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { name: 'قهرمان چالش', icon: Trophy, color: 'text-purple-500', bg: 'bg-purple-500/10' },
]

const clubs = [
  { name: 'حلقهٔ مطالعاتی حرکت', role: 'عضو', members: 12 },
  { name: 'باشگاه کتاب‌خوانی', role: 'مدیر', members: 8 },
]

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => {
        if (!r.ok) throw new Error('خطا')
        return r.json()
      })
      .then((data) => {
        setUser(data.user)
        setName(data.user?.displayName || data.user?.username || '')
        setBio(data.user?.bio || '')
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const saveProfile = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: name, bio }),
      })
      if (!res.ok) throw new Error('خطا')
      const data = await res.json()
      setUser((u) => (u ? { ...u, displayName: data.user.displayName, bio: data.user.bio } : u))
      setEditing(false)
    } catch {
      setError('خطا در ذخیره')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-muted-foreground">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-xl font-black">پروفایل</h1>
        </div>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-red-500 mb-2">{error || 'کاربر یافت نشد'}</p>
            <p className="text-xs text-muted-foreground">برای دیدن پروفایل باید وارد شوید.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const displayName = user.displayName || user.username

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">پروفایل</h1>
      </div>

      {/* Avatar + Name */}
      <Card>
        <CardContent className="flex flex-col items-center p-6 gap-3">
          <div className="relative">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 text-3xl font-bold text-white">
              {displayName.charAt(0)}
            </div>
            <button className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
              <Camera className="h-4 w-4" />
            </button>
          </div>
          {editing ? (
            <div className="w-full space-y-2">
              <input
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-center text-lg font-bold"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <textarea
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
              />
              <div className="flex gap-2 justify-center">
                <Button size="sm" onClick={saveProfile} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'ذخیره'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                  انصراف
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold">{displayName}</h2>
              <p className="text-sm text-muted-foreground">{user.bio || 'بدون بیوگرافی'}</p>
              <p className="text-xs text-muted-foreground">@{user.username}</p>
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                <Edit3 className="h-4 w-4 ml-1" /> ویرایش
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-primary">{user._count.posts}</p>
            <p className="text-xs text-muted-foreground">پست</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-emerald-500">{user._count.followers}</p>
            <p className="text-xs text-muted-foreground">دنبال‌کننده</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-amber-500">{user._count.following}</p>
            <p className="text-xs text-muted-foreground">دنبال‌شده</p>
          </CardContent>
        </Card>
      </div>

      {/* Badges */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-bold mb-3">نشان‌ها</h3>
          <div className="grid grid-cols-2 gap-2">
            {badges.map((b, i) => {
              const Icon = b.icon
              return (
                <div key={i} className={`flex items-center gap-2 p-2 rounded-lg ${b.bg}`}>
                  <Icon className={`h-5 w-5 ${b.color}`} />
                  <span className="text-sm font-medium">{b.name}</span>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Clubs */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-bold mb-3">باشگاه‌ها</h3>
          {clubs.map((c, i) => (
            <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">{c.name}</p>
                <p className="text-xs text-muted-foreground">
                  {c.role} • {c.members} عضو
                </p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Settings link */}
      <Link href="/dashboard/settings">
        <Card className="cursor-pointer hover:shadow-md">
          <CardContent className="flex items-center gap-3 p-4">
            <Settings className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium">تنظیمات</span>
            <ChevronLeft className="h-4 w-4 text-muted-foreground mr-auto" />
          </CardContent>
        </Card>
      </Link>
    </div>
  )
}
