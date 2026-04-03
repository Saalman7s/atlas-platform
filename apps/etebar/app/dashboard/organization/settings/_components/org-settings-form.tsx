'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

interface Org { id: string; name: string; code: string; type: string; registrationNo?: string | null; nationalId?: string | null; address?: string | null; phone?: string | null; ceoName?: string | null }

export function OrgSettingsForm({ org }: { org: Org }) {
  const router = useRouter()
  const [form, setForm] = useState({ name: org.name, code: org.code, type: org.type, registrationNo: org.registrationNo || '', nationalId: org.nationalId || '', address: org.address || '', phone: org.phone || '', ceoName: org.ceoName || '' })
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    setLoading(true)
    const res = await fetch(`/api/organizations/${org.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    setLoading(false)
    if (res.ok) { toast.success('تنظیمات ذخیره شد'); router.refresh() }
    else toast.error('خطا در ذخیره')
  }

  return (
    <Card className="p-6 max-w-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-1.5"><Label>نام سازمان</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
        <div className="space-y-1.5"><Label>کد سازمان</Label><Input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} /></div>
        <div className="space-y-1.5"><Label>نوع سازمان</Label>
          <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="GOVERNMENT">دولتی</SelectItem>
              <SelectItem value="PRIVATE">خصوصی</SelectItem>
              <SelectItem value="SEMI_GOVERNMENT">نیمه‌دولتی</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5"><Label>شماره ثبت</Label><Input value={form.registrationNo} onChange={e => setForm(f => ({ ...f, registrationNo: e.target.value }))} /></div>
        <div className="space-y-1.5"><Label>شناسه ملی</Label><Input value={form.nationalId} onChange={e => setForm(f => ({ ...f, nationalId: e.target.value }))} /></div>
        <div className="space-y-1.5"><Label>نام مدیرعامل</Label><Input value={form.ceoName} onChange={e => setForm(f => ({ ...f, ceoName: e.target.value }))} /></div>
        <div className="space-y-1.5"><Label>تلفن</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
        <div className="space-y-1.5 sm:col-span-2"><Label>آدرس</Label><Textarea value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} rows={2} /></div>
      </div>
      <div className="mt-6 flex justify-end">
        <Button onClick={handleSubmit} disabled={loading}>{loading ? 'در حال ذخیره...' : 'ذخیره تغییرات'}</Button>
      </div>
    </Card>
  )
}
