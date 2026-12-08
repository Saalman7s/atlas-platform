'use client'

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Upload, X } from 'lucide-react'
import { Alert, AlertDescription, AlertIcon, Button, Card, CardContent, CardHeader, CardTitle, Input, KeenIcon, Label } from '@atlas/ui'

export default function SignupDetailsPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [mobile, setMobile] = useState('')
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    fetch('/api/auth/register/verify-otp')
      .then(async (response) => {
        const body = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(body.error || 'شماره همراه تأیید نشده است.')
        if (active) setMobile(body.mobile)
      })
      .catch(() => router.replace('/signup'))
    return () => { active = false }
  }, [router])

  useEffect(() => () => {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
  }, [avatarPreview])

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('عکس پروفایل باید JPEG، PNG یا WebP باشد.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('حجم عکس پروفایل نباید بیشتر از ۵ مگابایت باشد.')
      return
    }

    setError('')
    try {
      const source = await createImageBitmap(file)
      const side = Math.min(source.width, source.height)
      const left = Math.floor((source.width - side) / 2)
      const top = Math.floor((source.height - side) / 2)
      const canvas = document.createElement('canvas')
      canvas.width = 300
      canvas.height = 300
      const context = canvas.getContext('2d')
      if (!context) throw new Error('CANVAS_UNAVAILABLE')
      context.drawImage(source, left, top, side, side, 0, 0, 300, 300)
      source.close()
      const cropped = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('IMAGE_PROCESSING_FAILED')), 'image/jpeg', 0.92)
      })
      setAvatarBlob(cropped)
      setAvatarPreview(URL.createObjectURL(cropped))
    } catch {
      setError('پردازش تصویر انجام نشد؛ تصویر دیگری انتخاب کنید.')
    }
  }

  function removeAvatar() {
    setAvatarBlob(null)
    setAvatarPreview('')
  }

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    const form = new FormData(event.currentTarget)
    form.delete('avatar')
    if (avatarBlob) form.append('avatar', avatarBlob, 'avatar.jpg')
    try {
      const response = await fetch('/api/auth/register', { method: 'POST', body: form })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(body.error || 'ساخت حساب انجام نشد.')
        return
      }
      sessionStorage.removeItem('bonyad-signup-mobile')
      const result = await signIn('password', {
        identifier: body.mobile,
        password: form.get('password'),
        redirect: false,
      })
      if (result?.error) {
        router.replace('/login')
        return
      }
      router.replace('/dashboard')
      router.refresh()
    } catch {
      setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="pb-2 text-center">
        <CardTitle className="text-xl">تکمیل اطلاعات حساب</CardTitle>
        <p className="text-sm text-muted-foreground">شمارهٔ همراه <span dir="ltr" className="font-medium">{mobile || '...'}</span> تأیید شد.</p>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="destructive" className="mb-4"><AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon><AlertDescription>{error}</AlertDescription></Alert>}
        <form onSubmit={createAccount} className="space-y-4">
          <div className="flex flex-col items-center gap-3 py-1">
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
            <div className="relative">
              {avatarPreview ? (
                <div className="relative size-24 overflow-hidden rounded-full border-2 border-primary">
                  <img src={avatarPreview} alt="پیش‌نمایش تصویر پروفایل" className="size-full object-cover" />
                  <button type="button" aria-label="حذف تصویر پروفایل" onClick={removeAvatar} className="absolute end-0 top-0 rounded-full bg-destructive p-1 text-destructive-foreground">
                    <X className="size-3" />
                  </button>
                </div>
              ) : (
                <button type="button" aria-label="انتخاب تصویر پروفایل" onClick={() => fileInputRef.current?.click()} className="flex size-24 items-center justify-center rounded-full border-2 border-dashed border-border bg-muted transition-colors hover:border-primary">
                  <Upload className="size-8 text-muted-foreground" />
                </button>
              )}
            </div>
            <div className="text-center">
              <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                {avatarPreview ? 'تغییر عکس' : 'انتخاب عکس پروفایل'}
              </Button>
              <p className="mt-1 text-xs text-muted-foreground">اختیاری · برش مربعی خودکار · حداکثر ۵ مگابایت</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="firstName" variant="primary">نام</Label>
            <Input id="firstName" name="firstName" autoComplete="given-name" minLength={2} maxLength={60} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lastName" variant="primary">نام خانوادگی</Label>
            <Input id="lastName" name="lastName" autoComplete="family-name" maxLength={80} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" variant="primary">رمز عبور</Label>
            <Input id="password" name="password" type="password" autoComplete="new-password" dir="ltr" className="text-left" minLength={8} maxLength={128} required />
            <p className="text-xs text-muted-foreground">حداقل ۸ نویسه</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="passwordConfirmation" variant="primary">تکرار رمز عبور</Label>
            <Input id="passwordConfirmation" name="passwordConfirmation" type="password" autoComplete="new-password" dir="ltr" className="text-left" minLength={8} maxLength={128} required />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading || !mobile}>
            {loading ? 'در حال ساخت حساب...' : 'ساخت حساب کاربری'}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">حساب دارید؟ <Link className="font-medium text-primary" href="/login">وارد شوید</Link></p>
      </CardContent>
    </Card>
  )
}
