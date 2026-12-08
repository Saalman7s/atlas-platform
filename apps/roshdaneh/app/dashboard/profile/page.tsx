'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Button } from '@atlas/ui'

type User = {
  id: string
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  _count: { shelfEntries: number; posts: number; followers: number; following: number }
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user)
        setDisplayName(d.user?.displayName ?? '')
        setBio(d.user?.bio ?? '')
      })
      .finally(() => setLoading(false))
  }, [])

  const save = async () => {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName, bio }),
    })
    const d = await res.json()
    setUser((prev) => (prev ? { ...prev, ...d.user } : prev))
    setEditing(false)
  }

  if (loading) return <div className="container mx-auto p-6"><p className="text-muted-foreground">در حال بارگذاری…</p></div>
  if (!user) return <div className="container mx-auto p-6"><p className="text-muted-foreground">کاربر یافت نشد.</p></div>

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center text-xl font-bold">
              {(user.displayName || user.username).charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold">{user.displayName || user.username}</h1>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
              {user.bio ? <p className="text-sm mt-1">{user.bio}</p> : null}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 mb-6 text-center">
            <div><p className="text-lg font-bold">{user._count.shelfEntries}</p><p className="text-xs text-muted-foreground">کتاب</p></div>
            <div><p className="text-lg font-bold">{user._count.posts}</p><p className="text-xs text-muted-foreground">پست</p></div>
            <div><p className="text-lg font-bold">{user._count.followers}</p><p className="text-xs text-muted-foreground">دنبال‌کننده</p></div>
            <div><p className="text-lg font-bold">{user._count.following}</p><p className="text-xs text-muted-foreground">دنبال‌شونده</p></div>
          </div>

          {editing ? (
            <div className="space-y-3">
              <Input placeholder="نام نمایشی" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              <Input placeholder="دربارهٔ من" value={bio} onChange={(e) => setBio(e.target.value)} />
              <div className="flex gap-2">
                <Button onClick={save}>ذخیره</Button>
                <Button variant="outline" onClick={() => setEditing(false)}>لغو</Button>
              </div>
            </div>
          ) : (
            <Button onClick={() => setEditing(true)}>ویرایش پروفایل</Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
