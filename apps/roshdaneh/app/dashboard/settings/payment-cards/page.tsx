'use client'

import { FormEvent, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent } from '@atlas/ui'
import { ChevronLeft, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { formatCardNumber, formatIban } from '@/bonyad/lib/payments/card-accounts'

type CardAccount = {
  id: string
  cardNumber: string
  holderName: string
  bankName: string | null
  iban: string | null
  label: string | null
  isActive: boolean
  sortOrder: number
}
type ApiError = { error?: string }
type FormState = { cardNumber: string; holderName: string; bankName: string; iban: string; label: string; sortOrder: string; isActive: boolean }
const emptyForm: FormState = { cardNumber: '', holderName: '', bankName: '', iban: '', label: '', sortOrder: '0', isActive: true }
const fieldClass = 'w-full rounded-md border bg-background px-3 py-2 text-sm'

export default function PaymentCardsPage() {
  const [cards, setCards] = useState<CardAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [denied, setDenied] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/itekaf/manage/card-accounts', { cache: 'no-store' })
      const body = await response.json() as ApiError & { cards?: CardAccount[] }
      if (!response.ok) {
        if (response.status === 403) setDenied(true)
        throw new Error(body.error || 'دریافت کارت‌ها ممکن نشد.')
      }
      setCards(body.cards ?? [])
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'دریافت کارت‌ها ممکن نشد.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    async function run() {
      if (active) await load()
    }
    void run()
    return () => { active = false }
  }, [load])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const payload = { ...form, sortOrder: Number(form.sortOrder || 0), bankName: form.bankName || undefined, iban: form.iban || undefined, label: form.label || undefined }
      const response = await fetch(editingId ? `/api/itekaf/manage/card-accounts/${editingId}` : '/api/itekaf/manage/card-accounts', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const body = await response.json() as ApiError
      if (!response.ok) throw new Error(body.error || 'ثبت کارت انجام نشد.')
      setNotice(editingId ? 'کارت ویرایش شد.' : 'کارت جدید ثبت شد.')
      setForm(emptyForm)
      setShowForm(false)
      setEditingId(null)
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ثبت کارت انجام نشد.')
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (card: CardAccount) => {
    setSaving(true); setError(''); setNotice('')
    try {
      const response = await fetch(`/api/itekaf/manage/card-accounts/${card.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !card.isActive }),
      })
      const body = await response.json() as ApiError
      if (!response.ok) throw new Error(body.error || 'تغییر وضعیت کارت انجام نشد.')
      setNotice(card.isActive ? 'کارت غیرفعال شد و به کاربران نمایش داده نمی‌شود.' : 'کارت فعال شد.')
      await load()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'تغییر وضعیت کارت انجام نشد.') } finally { setSaving(false) }
  }

  const remove = async (card: CardAccount) => {
    if (!window.confirm('این کارت حذف شود؟ سابقهٔ واریزی‌های قبلی حفظ می‌شود.')) return
    setSaving(true); setError(''); setNotice('')
    try {
      const response = await fetch(`/api/itekaf/manage/card-accounts/${card.id}`, { method: 'DELETE' })
      const body = await response.json() as ApiError
      if (!response.ok) throw new Error(body.error || 'حذف کارت انجام نشد.')
      setNotice('کارت حذف شد.')
      await load()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'حذف کارت انجام نشد.') } finally { setSaving(false) }
  }

  const startEdit = (card: CardAccount) => {
    setEditingId(card.id)
    setForm({ cardNumber: card.cardNumber, holderName: card.holderName, bankName: card.bankName ?? '', iban: card.iban ?? '', label: card.label ?? '', sortOrder: String(card.sortOrder), isActive: card.isActive })
    setShowForm(true)
  }

  if (denied) return (
    <div className="mx-auto max-w-xl p-4 md:p-8" dir="rtl">
      <Card><CardContent className="space-y-4 p-6 text-center">
        <h1 className="text-lg font-black">دسترسی ندارید</h1>
        <p className="text-sm text-muted-foreground">تعریف کارت‌های واریز فقط برای مدیر مجموعه یا راهبر اپ ممکن است.</p>
        <Link href="/dashboard/settings" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground">بازگشت به تنظیمات</Link>
      </CardContent></Card>
    </div>
  )

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/settings" aria-label="بازگشت به تنظیمات" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
          <div><h1 className="text-xl font-black">کارت‌های واریز اعتکاف</h1><p className="text-sm text-muted-foreground">کارت‌های فعال به کاربران پذیرفته‌شده نمایش داده می‌شوند.</p></div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className="ml-1 h-4 w-4" />تازه‌سازی</Button>
          <Button size="sm" onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm((value) => !value) }}><Plus className="ml-1 h-4 w-4" />کارت جدید</Button>
        </div>
      </header>

      {notice && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700">{notice}</p>}
      {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      {showForm && (
        <Card><CardContent className="p-5">
          <form className="space-y-3" onSubmit={(event) => void submit(event)}>
            <h2 className="font-bold">{editingId ? 'ویرایش کارت' : 'افزودن کارت واریز'}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm"><span>شمارهٔ کارت (۱۶ رقم)</span><input required inputMode="numeric" dir="ltr" className={fieldClass} value={form.cardNumber} onChange={(event) => setForm((current) => ({ ...current, cardNumber: event.target.value }))} placeholder="6037-9975-1234-5678" /></label>
              <label className="space-y-1 text-sm"><span>نام صاحب حساب</span><input required maxLength={100} className={fieldClass} value={form.holderName} onChange={(event) => setForm((current) => ({ ...current, holderName: event.target.value }))} /></label>
              <label className="space-y-1 text-sm"><span>نام بانک (اختیاری)</span><input maxLength={60} className={fieldClass} value={form.bankName} onChange={(event) => setForm((current) => ({ ...current, bankName: event.target.value }))} /></label>
              <label className="space-y-1 text-sm"><span>شبا (اختیاری)</span><input dir="ltr" className={fieldClass} value={form.iban} onChange={(event) => setForm((current) => ({ ...current, iban: event.target.value }))} placeholder="IR..." /></label>
              <label className="space-y-1 text-sm"><span>برچسب (اختیاری)</span><input maxLength={60} className={fieldClass} value={form.label} onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))} placeholder="کارت اصلی" /></label>
              <label className="space-y-1 text-sm"><span>ترتیب نمایش</span><input type="number" dir="ltr" className={fieldClass} value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))} /></label>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))} />فعال (نمایش به کاربران)</label>
            <div className="flex gap-2"><Button type="submit" disabled={saving}>{saving ? <Loader2 className="ml-1 h-4 w-4 animate-spin" /> : null}{editingId ? 'ذخیرهٔ تغییرات' : 'ثبت کارت'}</Button><Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingId(null) }}>انصراف</Button></div>
          </form>
        </CardContent></Card>
      )}

      {loading ? <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : cards.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">هنوز کارت واریزی تعریف نشده است. برای فعال شدن پرداخت کارت‌به‌کارت حداقل یک کارت فعال اضافه کنید.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {cards.map((card) => (
            <Card key={card.id}><CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="space-y-1 text-sm">
                <p className="font-bold">{card.holderName} {card.label && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal">{card.label}</span>} <span className={`rounded-full px-2 py-0.5 text-xs ${card.isActive ? 'bg-emerald-500/10 text-emerald-700' : 'bg-muted text-muted-foreground'}`}>{card.isActive ? 'فعال' : 'غیرفعال'}</span></p>
                <p className="font-mono" dir="ltr">{formatCardNumber(card.cardNumber)}</p>
                {card.bankName && <p className="text-xs text-muted-foreground">بانک: {card.bankName}</p>}
                {card.iban && <p className="text-xs text-muted-foreground" dir="ltr">شبا: {formatIban(card.iban)}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={saving} onClick={() => startEdit(card)}>ویرایش</Button>
                <Button size="sm" variant="outline" disabled={saving} onClick={() => void toggle(card)}>{card.isActive ? 'غیرفعال کردن' : 'فعال کردن'}</Button>
                <Button size="sm" variant="destructive" disabled={saving} onClick={() => void remove(card)}><Trash2 className="ml-1 h-4 w-4" />حذف</Button>
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  )
}
