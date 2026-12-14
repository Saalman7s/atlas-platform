'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@atlas/ui'

type Props = {
  clubId: string
  clubStatus: string
  membership: { role: string; status: string } | null
  canManage: boolean
}

export default function ClubActions({ clubId, clubStatus, membership, canManage }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function change(method: 'POST' | 'DELETE') {
    setBusy(true); setError('')
    const response = await fetch(`/api/clubs/${clubId}/membership`, { method })
    const body = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) return setError(body.error || 'به‌روزرسانی عضویت انجام نشد.')
    router.refresh()
  }

  const isMember = membership?.status === 'ACTIVE'
  const isRequested = membership?.status === 'REQUESTED'

  return <div className="space-y-2">
    <div className="flex flex-wrap gap-2">
      {canManage && <Link className="inline-flex h-9 items-center rounded-md border px-3 text-sm" href={`/dashboard/clubs/manage?club=${clubId}`}>مدیریت باشگاه</Link>}
      {!isMember && !isRequested && <Button variant="primary" size="sm" disabled={busy || clubStatus !== 'OPEN'} onClick={() => change('POST')}>
        {clubStatus === 'OPEN' ? 'درخواست عضویت' : 'عضویت بسته است'}
      </Button>}
      {isRequested && <Button variant="outline" size="sm" disabled={busy} onClick={() => change('DELETE')}>لغو درخواست عضویت</Button>}
      {isMember && membership?.role !== 'OWNER' && <Button variant="outline" size="sm" disabled={busy} onClick={() => change('DELETE')}>{membership?.role === 'MANAGER' ? 'کنارگذاشتن مدیریت' : 'ترک باشگاه'}</Button>}
      {isMember && membership?.role !== 'MEMBER' && <span className="inline-flex h-9 items-center rounded-md bg-muted px-3 text-xs text-muted-foreground">
        {membership?.role === 'OWNER' ? 'شما مالک این باشگاه هستید' : 'شما مدیر این باشگاه هستید'}
      </span>}
    </div>
    {error && <p className="text-xs text-destructive">{error}</p>}
  </div>
}
