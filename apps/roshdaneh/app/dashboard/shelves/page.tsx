'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Library, ChevronLeft, Plus, BookOpen } from 'lucide-react'

interface Shelf {
  id: string
  name: string
  books: number
  color: string
}

const initialShelves: Shelf[] = [
  { id: '1', name: 'در حال خواندن', books: 3, color: 'bg-blue-500' },
  { id: '2', name: 'خوانده‌شده', books: 12, color: 'bg-emerald-500' },
  { id: '3', name: 'می‌خواهم بخوانم', books: 8, color: 'bg-amber-500' },
  { id: '4', name: 'علاقه‌مندی‌ها', books: 5, color: 'bg-purple-500' },
]

export default function ShelvesPage() {
  const [shelves, setShelves] = useState(initialShelves)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')

  const addShelf = () => {
    if (!newName.trim()) return
    setShelves((s) => [...s, { id: Date.now().toString(), name: newName.trim(), books: 0, color: 'bg-gray-500' }])
    setNewName('')
    setShowAdd(false)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/library" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">قفسه‌ها</h1>
      </div>

      <button
        onClick={() => setShowAdd(!showAdd)}
        className="w-full py-3 rounded-xl border-2 border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2"
      >
        <Plus className="h-5 w-5" /> قفسهٔ جدید
      </button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 flex gap-2">
            <input
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام قفسه"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button onClick={addShelf} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">
              ایجاد
            </button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3">
        {shelves.map((s) => (
          <Card key={s.id} className="cursor-pointer hover:shadow-md">
            <CardContent className="p-4 space-y-2">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${s.color}/10`}>
                <Library className={`h-6 w-6 ${s.color.replace('bg-', 'text-')}`} />
              </div>
              <p className="font-bold text-sm">{s.name}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <BookOpen className="h-3 w-3" /> {s.books} کتاب
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
