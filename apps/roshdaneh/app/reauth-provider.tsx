'use client'

import { createContext, useCallback, useContext, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Input, Label } from '@atlas/ui'

const ReauthContext = createContext<typeof fetch | null>(null)

type Challenge = { url: string; init: RequestInit; resolve: (response: Response) => void; firstResponse: Response }

export function ReauthProvider({ children }: { children: ReactNode }) {
  const pending = useRef<Challenge | null>(null)
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const request = useCallback<typeof fetch>(async (url, init) => {
    const response = await fetch(url, init)
    if (response.status !== 428 || typeof url !== 'string' || !url.startsWith('/api/')) return response
    const result = await response.clone().json().catch(() => null)
    if (result?.code !== 'REAUTH_REQUIRED' || pending.current) return response
    return new Promise<Response>((resolve) => {
      pending.current = { url, init: init ?? {}, resolve, firstResponse: response }
      setError('')
      setPassword('')
      setOpen(true)
    })
  }, [])

  function finish(response?: Response) {
    const current = pending.current
    pending.current = null
    setOpen(false)
    setPassword('')
    if (current) current.resolve(response ?? current.firstResponse)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const current = pending.current
    if (!current || saving || !password) return
    setSaving(true)
    setError('')
    try {
      const body = typeof current.init.body === 'string' ? JSON.parse(current.init.body) : {}
      const headers = new Headers(current.init.headers)
      headers.set('Content-Type', 'application/json')
      const response = await fetch(current.url, { ...current.init, redirect: 'error', headers, body: JSON.stringify({ ...body, reauthPassword: password }) })
      if (response.status === 401 || response.status === 429) {
        const result = await response.clone().json().catch(() => null)
        if (result?.code === 'REAUTH_INVALID' || result?.code === 'REAUTH_LIMIT') {
          setError(result.error)
          setPassword('')
          return
        }
      }
      finish(response)
    } catch {
      setError('ارتباط برقرار نشد. دوباره تلاش کنید.')
    } finally {
      setSaving(false)
    }
  }

  return <ReauthContext.Provider value={request}>
    {children}
    <Dialog open={open} onOpenChange={(value) => { if (!value && !saving) finish() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تأیید هویت برای اقدام مدیریتی</DialogTitle>
          <DialogDescription>برای تأیید همین درخواست، رمز عبور فعلی حساب خود را وارد کنید.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="governance-current-password">رمز عبور فعلی</Label>
            <Input id="governance-current-password" name="current-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>{saving ? 'در حال بررسی…' : 'تأیید درخواست'}</Button>
            <Button type="button" variant="outline" disabled={saving} onClick={() => finish()}>انصراف</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </ReauthContext.Provider>
}

export function useReauthRequest() {
  return useContext(ReauthContext) ?? fetch
}
