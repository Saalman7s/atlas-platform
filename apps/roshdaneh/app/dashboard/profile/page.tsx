'use client'

import { useState } from 'react'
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
} from 'lucide-react'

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
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('علی رضایی')
  const [bio, setBio] = useState('علاقه‌مند به مطالعه و رشد فردی')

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
              {name.charAt(0)}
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
                <Button size="sm" onClick={() => setEditing(false)}>
                  ذخیره
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                  انصراف
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold">{name}</h2>
              <p className="text-sm text-muted-foreground">{bio}</p>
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
            <p className="text-2xl font-black text-primary">۲۴</p>
            <p className="text-xs text-muted-foreground">کتاب خوانده</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-emerald-500">۱۲</p>
            <p className="text-xs text-muted-foreground">فعالیت</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-amber-500">۸</p>
            <p className="text-xs text-muted-foreground">نشان</p>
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
