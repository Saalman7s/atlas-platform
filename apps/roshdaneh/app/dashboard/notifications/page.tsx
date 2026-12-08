'use client'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@atlas/ui'
type N = { id: string; type: string; title: string; body: string | null; read: boolean; createdAt: string }
export default function NotificationsPage() {
  const [items, setItems] = useState<N[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { fetch('/api/notifications').then((r) => r.json()).then((d) => setItems(d.notifications ?? [])).finally(() => setLoading(false)) }, [])
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">اعلان‌ها</h1>
      {loading ? <p className="text-muted-foreground">در حال بارگذاری…</p> : items.length === 0 ? <p className="text-muted-foreground">اعلانی نیست.</p> : (
        <div className="space-y-2">
          {items.map((n) => (
            <Card key={n.id}><CardContent className="p-4">
              <p className="font-medium text-sm">{n.title}</p>
              {n.body ? <p className="text-xs text-muted-foreground mt-1">{n.body}</p> : null}
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  )
}
