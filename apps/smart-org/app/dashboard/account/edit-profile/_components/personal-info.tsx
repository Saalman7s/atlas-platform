// کارت «اطلاعات شخصی» — ویرایش درجای نام و ایمیل.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/home/edit-profile/
// components/personal-info.tsx` — همان `EditableRow` (آیکون مداد ⇒ `Input` ⇒
// تیک ذخیره، Enter ذخیره و Escape لغو) و همان جدول سه‌ستونه.
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/settings-sidebar.html
// (بلوک «Personal Info»).
//
// drift ها از شبک، همه آگاهانه:
//  1) `api.put('/api/v1/account/profile')` ی axios ⇒ `fetch('/api/account/profile',
//     { method: 'PATCH' })` — الگوی این اپ، بی axios و بی zustand.
//  2) شبک `first_name`/`last_name` دارد؛ این اپ یک ستون `fullName` دارد.
//  3) به‌جای نوشتن در `localStorage` و `useAuthStore.setState`،
//     `router.refresh()` صدا زده می‌شود: سربرگ و صفحه‌ی پروفایل server component
//     هستند و از DB می‌خوانند، پس حالت تکراری در کلاینت نگه نمی‌داریم.
//  4) خطا از بدنه‌ی پاسخ (`error`) خوانده می‌شود، نه `err.response.data.detail`؛
//     پیام واقعی سرور (مثلاً «این ایمیل قبلاً ثبت شده است») به کاربر می‌رسد.
//  5) آپلود و برش آواتار نیامد: `User` ی این اپ ستون `avatarUrl` ندارد و کارت
//     گفته migration نساز ⇒ ردیف آواتار با نشان «به‌زودی».
//     TODO(smart-org account): `User.avatarUrl` + آپلود با `@atlas/s3`.
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ComingSoonBadge,
  Input,
  KeenIcon,
  Table,
  TableBody,
  TableCell,
  TableRow,
  UserAvatar,
} from '@atlas/ui'

type EditableField = 'fullName' | 'email'

interface EditableRowProps {
  label: string
  value: string
  field: EditableField
  placeholder?: string
  inputType?: 'text' | 'email'
  onSave: (field: EditableField, value: string) => Promise<void>
}

function EditableRow({ label, value, field, placeholder, inputType = 'text', onSave }: EditableRowProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (saving) return
    setSaving(true)
    try {
      await onSave(field, draft)
      setEditing(false)
    } catch {
      // پیام خطا در `onSave` نشان داده شد؛ ردیف در حالت ویرایش می‌ماند تا
      // کاربر مقدار را اصلاح کند و نوشته‌اش از دست نرود.
    } finally {
      setSaving(false)
    }
  }

  return (
    <TableRow>
      <TableCell className="min-w-28 py-3 font-normal text-secondary-foreground">{label}</TableCell>
      <TableCell className="py-3 text-sm font-normal">
        {editing ? (
          <Input
            type={inputType}
            dir={inputType === 'email' ? 'ltr' : undefined}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            className="h-8 text-sm"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave()
              if (e.key === 'Escape') {
                setDraft(value)
                setEditing(false)
              }
            }}
          />
        ) : (
          <span className="text-foreground" dir={inputType === 'email' ? 'ltr' : undefined}>
            {value || '—'}
          </span>
        )}
      </TableCell>
      <TableCell className="py-3 text-center">
        {editing ? (
          <div className="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              mode="icon"
              onClick={handleSave}
              disabled={saving}
              aria-label={`ذخیره ${label}`}
            >
              <KeenIcon icon="check" className="text-success" />
            </Button>
            <Button
              variant="ghost"
              mode="icon"
              disabled={saving}
              onClick={() => {
                setDraft(value)
                setEditing(false)
              }}
              aria-label="لغو"
            >
              <KeenIcon icon="cross" className="text-muted-foreground" />
            </Button>
          </div>
        ) : (
          <Button
            variant="ghost"
            mode="icon"
            onClick={() => {
              setDraft(value)
              setEditing(true)
            }}
            aria-label={`ویرایش ${label}`}
          >
            <KeenIcon icon="pencil" className="text-primary" />
          </Button>
        )}
      </TableCell>
    </TableRow>
  )
}

export interface PersonalInfoProps {
  fullName: string
  mobile: string
  email: string | null
  nationalCode: string | null
  isActive: boolean
  joinedAtLabel: string
}

export function PersonalInfo({
  fullName,
  mobile,
  email,
  nationalCode,
  isActive,
  joinedAtLabel,
}: PersonalInfoProps) {
  const router = useRouter()
  const { update } = useSession()

  async function handleFieldSave(field: EditableField, value: string) {
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    })
    const json = (await res.json().catch(() => null)) as { error?: string } | null
    if (!res.ok) {
      toast.error(json?.error ?? 'ذخیره نشد؛ دوباره تلاش کنید')
      throw new Error('save failed')
    }
    toast.success('ذخیره شد')
    // سربرگ حساب و صفحه‌ی پروفایل سمت سرور از DB می‌خوانند.
    // نام منوی کاربر از JWT می‌آید ⇒ با update() توکن تازه می‌شود (lib/auth.ts، trigger 'update').
    if (field === 'fullName') await update({ name: value })
    router.refresh()
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات شخصی</CardTitle>
      </CardHeader>
      <CardContent className="p-0 pb-3">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="min-w-28 py-2 font-normal text-secondary-foreground">تصویر</TableCell>
              <TableCell className="py-2 text-sm font-normal text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span>حروف اول نام</span>
                  <ComingSoonBadge />
                </div>
              </TableCell>
              <TableCell className="py-2 text-center">
                <div className="flex items-center justify-center">
                  <UserAvatar name={fullName} size="md" />
                </div>
              </TableCell>
            </TableRow>

            <EditableRow
              label="نام و نام خانوادگی"
              value={fullName}
              field="fullName"
              onSave={handleFieldSave}
            />

            <TableRow>
              <TableCell className="py-3 font-normal text-secondary-foreground">موبایل</TableCell>
              <TableCell className="py-3 text-sm font-normal text-foreground">
                <span dir="ltr">{mobile}</span>
              </TableCell>
              <TableCell className="py-3 text-center">
                <span className="text-xs text-muted-foreground">شناسه‌ی ورود — تغییرش از این بخش نیست</span>
              </TableCell>
            </TableRow>

            <EditableRow
              label="ایمیل"
              value={email ?? ''}
              field="email"
              inputType="email"
              placeholder="name@example.com"
              onSave={handleFieldSave}
            />

            <TableRow>
              <TableCell className="py-3 font-normal text-secondary-foreground">کد ملی</TableCell>
              <TableCell className="py-3 text-sm font-normal text-foreground">
                {nationalCode ? <span dir="ltr">{nationalCode}</span> : '—'}
              </TableCell>
              <TableCell className="py-3 text-center">
                <span className="text-xs text-muted-foreground">ثبت و تغییرش کار مدیر محیط کاری است</span>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell className="py-3 font-normal text-secondary-foreground">وضعیت</TableCell>
              <TableCell className="py-3">
                <Badge variant={isActive ? 'success' : 'destructive'} appearance="light" size="sm">
                  {isActive ? 'فعال' : 'غیرفعال'}
                </Badge>
              </TableCell>
              <TableCell className="py-3" />
            </TableRow>

            <TableRow>
              <TableCell className="py-3 font-normal text-secondary-foreground">تاریخ عضویت</TableCell>
              <TableCell className="py-3 text-sm font-normal text-foreground">{joinedAtLabel}</TableCell>
              <TableCell className="py-3" />
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
