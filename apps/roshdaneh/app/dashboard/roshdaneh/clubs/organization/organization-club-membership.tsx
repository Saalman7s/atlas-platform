'use client'

import { useReauthRequest } from '@/app/reauth-provider'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@atlas/ui'

export function OrganizationClubMembership({ clubId, status, canApply }: { clubId: string; status: string | null; canApply: boolean }) {
  const router = useRouter()
  const privilegedRequest = useReauthRequest()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const requested = status === 'REQUESTED'
  if (!requested && !canApply) return <p className="text-sm text-muted-foreground">عضویت در حال حاضر در دسترس نیست.</p>

  async function submit() {
    setPending(true)
    setError('')
    try {
      const response = await privilegedRequest(`/api/clubs/${encodeURIComponent(clubId)}/membership`, { method: requested ? 'DELETE' : 'POST' })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error || 'به‌روزرسانی عضویت انجام نشد.')
      }
      router.refresh()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'به‌روزرسانی عضویت انجام نشد.')
    } finally {
      setPending(false)
    }
  }

  return <div className="space-y-2">
    {requested && <p role="status" className="text-sm text-muted-foreground">درخواست در انتظار بررسی است.</p>}
    <Button size="sm" variant="outline" onClick={submit} disabled={pending}>{pending ? 'در حال ثبت…' : requested ? 'پس‌گرفتن درخواست' : 'درخواست عضویت'}</Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>
}
