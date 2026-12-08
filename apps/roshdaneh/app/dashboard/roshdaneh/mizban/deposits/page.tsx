'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Package, Plus, ChevronLeft, Search, Printer, CheckCircle, X, Filter } from 'lucide-react'

interface Deposit {
  id: string
  depositor: string
  phone: string
  items: string
  quantity: number
  date: string
  time: string
  returned: boolean
  returnedDate?: string
  note?: string
}

const initialDeposits: Deposit[] = [
  { id: '1', depositor: 'علی رضایی', phone: '09121234567', items: 'کیف، کفش', quantity: 2, date: '۱۵ تیر', time: '۱۴:۳۰', returned: false, note: 'کیف مشکی' },
  { id: '2', depositor: 'فاطمه محمدی', phone: '09129876543', items: 'کتاب، شال', quantity: 2, date: '۱۴ تیر', time: '۱۰:۱۵', returned: true, returnedDate: '۱۵ تیر', note: '' },
  { id: '3', depositor: 'حسین کریمی', phone: '09121112233', items: 'گوشی، کیف پول', quantity: 2, date: '۱۶ تیر', time: '۰۹:۴۵', returned: false, note: 'گوشی سامسونگ' },
  { id: '4', depositor: 'مریم احمدی', phone: '09124445566', items: 'لباس', quantity: 3, date: '۱۶ تیر', time: '۱۶:۲۰', returned: false, note: '' },
  { id: '5', depositor: 'رضا حسینی', phone: '09127778899', items: 'کوله پشتی', quantity: 1, date: '۱۳ تیر', time: '۱۱:۰۰', returned: true, returnedDate: '۱۴ تیر', note: '' },
]

export default function DepositsPage() {
  const [deposits, setDeposits] = useState(initialDeposits)
  const [showAdd, setShowAdd] = useState(false)
  const [search, setSearch] = useState('')
  const [filterReturned, setFilterReturned] = useState<'all' | 'pending' | 'returned'>('all')
  const [newDepositor, setNewDepositor] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newItems, setNewItems] = useState('')
  const [newQuantity, setNewQuantity] = useState('1')
  const [newNote, setNewNote] = useState('')

  const filtered = useMemo(() => {
    return deposits.filter((d) => {
      const matchSearch =
        !search ||
        d.depositor.includes(search) ||
        d.phone.includes(search) ||
        d.items.includes(search) ||
        d.note?.includes(search)
      const matchFilter =
        filterReturned === 'all' ||
        (filterReturned === 'pending' && !d.returned) ||
        (filterReturned === 'returned' && d.returned)
      return matchSearch && matchFilter
    })
  }, [deposits, search, filterReturned])

  const stats = useMemo(() => ({
    total: deposits.length,
    pending: deposits.filter((d) => !d.returned).length,
    returned: deposits.filter((d) => d.returned).length,
  }), [deposits])

  const addDeposit = () => {
    if (!newDepositor.trim() || !newItems.trim()) return
    const now = new Date()
    setDeposits((d) => [
      {
        id: Date.now().toString(),
        depositor: newDepositor.trim(),
        phone: newPhone.trim(),
        items: newItems.trim(),
        quantity: parseInt(newQuantity) || 1,
        date: 'امروز',
        time: now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
        returned: false,
        note: newNote.trim(),
      },
      ...d,
    ])
    setNewDepositor('')
    setNewPhone('')
    setNewItems('')
    setNewQuantity('1')
    setNewNote('')
    setShowAdd(false)
  }

  const markReturned = (id: string) => {
    const now = new Date()
    setDeposits((d) =>
      d.map((x) =>
        x.id === id
          ? { ...x, returned: true, returnedDate: 'امروز', time: now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) }
          : x,
      ),
    )
  }

  const removeDeposit = (id: string) => {
    setDeposits((d) => d.filter((x) => x.id !== id))
  }

  const handlePrint = (deposit: Deposit) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    printWindow.document.write(`
      <html dir="rtl"><head><title>قبض امانت</title>
      <style>body{font-family:tahoma,sans-serif;padding:20px;direction:rtl} .box{border:2px solid #333;padding:20px;max-width:400px;margin:0 auto} h2{text-align:center} .row{display:flex;justify-content:space-between;margin:8px 0;border-bottom:1px dashed #ccc;padding-bottom:4px} .label{font-weight:bold}</style>
      </head><body><div class="box">
      <h2>قبض امانت</h2>
      <div class="row"><span class="label">نام سپارنده:</span><span>${deposit.depositor}</span></div>
      <div class="row"><span class="label">شماره تماس:</span><span>${deposit.phone || '-'}</span></div>
      <div class="row"><span class="label">اقلام:</span><span>${deposit.items}</span></div>
      <div class="row"><span class="label">تعداد:</span><span>${deposit.quantity}</span></div>
      <div class="row"><span class="label">تاریخ:</span><span>${deposit.date} - ${deposit.time}</span></div>
      ${deposit.note ? `<div class="row"><span class="label">توضیحات:</span><span>${deposit.note}</span></div>` : ''}
      <div class="row"><span class="label">وضعیت:</span><span>${deposit.returned ? 'بازگردانده شد' : 'در امانت'}</span></div>
      ${deposit.returned && deposit.returnedDate ? `<div class="row"><span class="label">تاریخ بازگشت:</span><span>${deposit.returnedDate}</span></div>` : ''}
      <p style="text-align:center;margin-top:20px;font-size:12px;color:#666">لطفاً این قبض را نگه دارید</p>
      </div></body></html>
    `)
    printWindow.document.close()
    printWindow.print()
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
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-primary">{stats.total}</p>
            <p className="text-xs text-muted-foreground">کل</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-amber-500">{stats.pending}</p>
            <p className="text-xs text-muted-foreground">در امانت</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-emerald-500">{stats.returned}</p>
            <p className="text-xs text-muted-foreground">بازگردانده</p>
          </CardContent>
        </Card>
      </div>

      {/* Search + Filter */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm"
            placeholder="جستجوی نام، شماره، اقلام..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1">
          {(['all', 'pending', 'returned'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilterReturned(f)}
              className={`px-3 py-2 rounded-lg text-xs font-medium ${
                filterReturned === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}
            >
              {f === 'all' ? 'همه' : f === 'pending' ? 'در امانت' : 'بازگردانده'}
            </button>
          ))}
        </div>
      </div>

      {/* Add Button */}
      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> امانات جدید
      </Button>

      {/* Add Form */}
      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="نام سپارنده *"
                value={newDepositor}
                onChange={(e) => setNewDepositor(e.target.value)}
              />
              <input
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="شماره تماس"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
            </div>
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="اقلام سپرده‌شده *"
              value={newItems}
              onChange={(e) => setNewItems(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="تعداد"
                type="number"
                value={newQuantity}
                onChange={(e) => setNewQuantity(e.target.value)}
              />
              <input
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="توضیحات"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={addDeposit} disabled={!newDepositor.trim() || !newItems.trim()}>
                ثبت امانت
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
                انصراف
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              {search || filterReturned !== 'all' ? 'نتیجه‌ای یافت نشد.' : 'هنوز امانتی ثبت نشده است.'}
            </CardContent>
          </Card>
        ) : (
          filtered.map((d) => (
            <Card key={d.id} className={d.returned ? 'opacity-70' : ''}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${d.returned ? 'bg-emerald-500/10' : 'bg-amber-500/10'}`}>
                    <Package className={`h-5 w-5 ${d.returned ? 'text-emerald-500' : 'text-amber-500'}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold">{d.depositor}</p>
                      {d.returned ? (
                        <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          بازگردانده شد
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                          در امانت
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{d.items} (×{d.quantity})</p>
                    {d.phone && <p className="text-xs text-muted-foreground">📞 {d.phone}</p>}
                    {d.note && <p className="text-xs text-muted-foreground">📝 {d.note}</p>}
                    <p className="text-xs text-muted-foreground">
                      {d.date} • {d.time}
                      {d.returned && d.returnedDate && ` → بازگشت: ${d.returnedDate}`}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 pt-2 border-t border-border/50">
                  {!d.returned && (
                    <Button size="sm" onClick={() => markReturned(d.id)}>
                      <CheckCircle className="h-4 w-4 ml-1" /> بازگردانی
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => handlePrint(d)}>
                    <Printer className="h-4 w-4 ml-1" /> چاپ قبض
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => removeDeposit(d.id)}>
                    <X className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
