// انتخاب تأمین‌کننده، با امکان ساختن همان‌جا.
//
// ⚠️ چرا لازم شد: `Product.supplierId` اجباری است و فرم محصول تأمین‌کننده را از یک
// فهرست کشویی می‌گیرد — ولی هیچ صفحه‌ای در کل اپ برای ساختن تأمین‌کننده وجود نداشت
// (فقط `POST /api/suppliers` که صفحهٔ import صدایش می‌زد). روی یک نصب تازه این یعنی
// فهرست خالی، هیچ محصولی قابل ثبت نیست، و فروشگاه از همان اول بلااستفاده است.
// در تست نصب دوم (۱۴۰۵/۰۶/۰۹) دقیقاً همین بن‌بست دیده شد.
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Button,
  Input,
  KeenIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import { useSupplierOptions } from '../hooks/use-products'

interface Props {
  id: string
  value: string
  onChange: (value: string) => void
}

export function SupplierSelect({ id, value, onChange }: Props) {
  const qc = useQueryClient()
  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN'
  const suppliers = useSupplierOptions()
  const options = suppliers.data?.data ?? []
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')

  const create = useMutation({
    // API خودش findOrCreate است، پس زدن نام تکراری خطا نمی‌دهد و همان ردیف را برمی‌گرداند
    mutationFn: (supplierName: string) =>
      apiFetch<{ success: true; data: { id: string; name: string } }>(
        '/api/suppliers',
        jsonBody('POST', { name: supplierName }),
      ),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['bazaar-suppliers'] })
      onChange(res.data.id)
      setCreating(false)
      setName('')
      toast.success(`تأمین‌کنندهٔ «${res.data.name}» انتخاب شد`)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  if (creating) {
    return (
      <div className="flex gap-2">
        <Input
          autoFocus
          placeholder="نام تأمین‌کنندهٔ جدید"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (name.trim()) create.mutate(name.trim())
            }
            if (e.key === 'Escape') setCreating(false)
          }}
        />
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!name.trim() || create.isPending}
          onClick={() => create.mutate(name.trim())}
        >
          افزودن
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setCreating(false)}>
          انصراف
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={id} className="flex-1">
            <SelectValue
              placeholder={
                suppliers.isLoading
                  ? 'در حال بارگذاری...'
                  : options.length === 0
                    ? 'هنوز تأمین‌کننده‌ای ثبت نشده'
                    : 'انتخاب تأمین‌کننده'
              }
            />
          </SelectTrigger>
          <SelectContent>
            {options.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          mode="icon"
          size="icon"
          aria-label="تأمین‌کنندهٔ جدید"
          title="تأمین‌کنندهٔ جدید"
          onClick={() => setCreating(true)}
        >
          <KeenIcon icon="plus" className="size-3.5" />
        </Button>
      </div>
      {isAdmin && (
        <Link href="/suppliers" className="text-xs text-primary hover:underline">
          مدیریت تأمین‌کننده‌ها
        </Link>
      )}
    </div>
  )
}
