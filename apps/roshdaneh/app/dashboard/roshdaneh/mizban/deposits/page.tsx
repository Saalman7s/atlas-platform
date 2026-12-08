'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import {
  Package,
  ChevronLeft,
  Plus,
  Search,
  Printer,
  Loader2,
  CheckCircle,
  Clock,
} from 'lucide-react'

interface DepositItem {
  id: string
  title: string
  quantity: number
  note: string | null
}

interface Deposit {
  id: string
  receiptNumber: number
  depositorName: string
  depositorNc: string | null
  phone: string | null
  status: string
  storedAt: string
  returnedAt: string | null
  note: string | null
  items: DepositItem[]
}

export default function DepositsPage() {
  const [deposits, setDeposits] = useState<Deposit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newNc, setNewNc] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newItems, setNewItems] = useState([{ title: '', quantity: 1 }])
  const [saving, setSaving] = useState(false)
  const [returning, setReturning] = useState<string | null>(null)

  const fetchDeposits = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (statusFilter) params.set('status', statusFilter)
      if (search) params.set('search', search)
      const res = await fetch(`/api/mizban/deposits?${params}`)
      if (!res.ok) throw new Error('خطا در دریافت امانات')
      const data = await res.json()
      setDeposits(data.deposits ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDeposits()
  }, [statusFilter])

  const handleSearch = () => fetchDeposits()

  const handleAdd = async () => {
    if (!newName.trim()) return
    setSaving(true)
    try {
      const res = await fetch('/api/mizban/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          depositorName: newName.trim(),
          depositorNc: newNc.trim() || undefined,
          phone: newPhone.trim() || undefined,
          items: newItems.filter((i) => i.title.trim()),
        }),
      })
      if (!res.ok) throw new Error('خطا')
      const data = await res.json()
      setDeposits((d) => [data.deposit, ...d])
      setNewName('')
      setNewNc('')
      setNewPhone('')
      setNewItems([{ title: '', quantity: 1 }])
      setShowAdd(false)
    } catch {
      setError('خطا در ثبت امانات')
    } finally {
      setSaving(false)
    }
  }

  const handleReturn = async (id: string) => {
    setReturning(id)
    try {
      const res = await fetch(`/api/mizban/deposits/${id}/return`, { method: 'POST' })
      if (!res.ok) throw new Error('خطا')
      const data = await res.json()
      setDeposits((d) => d.map((dep) => (dep.id === id ? data.deposit : dep)))
    } catch {
      setError('خطا در عودت امانات')
    } finally {
      setReturning(null)
    }
  }

  const statusLabel = (s: string) => {
    if (s === 'STORED') return 'نگهداری'
    if (s === 'RETURNED') return 'عودت‌شده'
    return s
  }

  const statusColor = (s: string) => {
    if (s === 'STORED') return 'bg-amber-500/10 text-amber-600'
    if (s === 'RETURNED') return 'bg-emerald-500/10 text-emerald-600'
    return 'bg-muted text-muted-foreground'
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">امانات</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-amber-500">
              {deposits.filter((d) => d.status === 'STORED').length}
            </p>
            <p className="text-xs text-muted-foreground">در نگهداری</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-emerald-500">
              {deposits.filter((d) => d.status === 'RETURNED').length}
            </p>
            <p className="text-xs text-muted-foreground">عودت‌شده</p>
          </CardContent>
        </Card>
      </div>

      {/* Search + Filter */}
      <div className="flex gap-2">
        <div className="flex-1 flex gap-2">
          <input
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
            placeholder="جست‌وجوی امانت‌گیرنده..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <Button size="sm" onClick={handleSearch}>
            <Search className="h-4 w-4" />
          </Button>
        </div>
        <select
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">همه</option>
          <option value="STORED">نگهداری</option>
          <option value="RETURNED">عودت‌شده</option>
        </select>
      </div>

      {/* Add button */}
      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> ثبت امانات جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام امانت‌گیرنده"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="کد ملی"
                value={newNc}
                onChange={(e) => setNewNc(e.target.value)}
              />
              <input
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="تلفن"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">اقلام:</p>
              {newItems.map((item, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    placeholder="عنوان قلم"
                    value={item.title}
                    onChange={(e) => {
                      const updated = [...newItems]
                      updated[i].title = e.target.value
                      setNewItems(updated)
                    }}
                  />
                  <input
                    type="number"
                    min={1}
                    className="w-20 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    value={item.quantity}
                    onChange={(e) => {
                      const updated = [...newItems]
                      updated[i].quantity = Number(e.target.value) || 1
                      setNewItems(updated)
                    }}
                  />
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setNewItems([...newItems, { title: '', quantity: 1 }])}
              >
                <Plus className="h-4 w-4 ml-1" /> قلم جدید
              </Button>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'ثبت'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
                انصراف
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {error && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-red-500 mb-2">{error}</p>
            <Button size="sm" onClick={fetchDeposits}>تلاش مجدد</Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <div className="space-y-3">
          {deposits.map((dep) => (
            <Card key={dep.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
                    <Package className="h-5 w-5 text-amber-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold">{dep.depositorName}</p>
                    <p className="text-xs text-muted-foreground">
                      رسید #{dep.receiptNumber} • {new Date(dep.storedAt).toLocaleDateString('fa-IR')}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${statusColor(dep.status)}`}>
                    {statusLabel(dep.status)}
                  </span>
                </div>
                {dep.items.length > 0 && (
                  <div className="text-xs text-muted-foreground space-y-1">
                    {dep.items.map((item) => (
                      <p key={item.id}>
                        • {item.title} (×{item.quantity})
                        {item.note ? ` — ${item.note}` : ''}
                      </p>
                    ))}
                  </div>
                )}
                {dep.status === 'STORED' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleReturn(dep.id)}
                    disabled={returning === dep.id}
                  >
                    {returning === dep.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 ml-1" /> عودت
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          {deposits.length === 0 && (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                اماناتی یافت نشد.
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
