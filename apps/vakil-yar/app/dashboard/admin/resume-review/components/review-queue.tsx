'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
  Button, Badge, Textarea,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter,
  EmptyState,
} from '@atlas/ui'
import type { LawyerProfile, Specialty, User } from '@/lib/db'

type QueueProfile = LawyerProfile & { user: User; specialties: Specialty[] }

export function ReviewQueue({ profiles: initialProfiles }: { profiles: QueueProfile[] }) {
  const [profiles, setProfiles] = useState(initialProfiles)
  const [rejectTarget, setRejectTarget] = useState<QueueProfile | null>(null)
  const [reason, setReason] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  async function approve(profile: QueueProfile) {
    setBusyId(profile.id)
    try {
      const res = await fetch(`/api/admin/resume-review/${profile.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در تأیید رزومه')
        return
      }
      setProfiles((prev) => prev.filter((p) => p.id !== profile.id))
      toast.success(`رزومه‌ی ${profile.user.fullName} منتشر شد`)
    } finally {
      setBusyId(null)
    }
  }

  async function submitReject() {
    if (!rejectTarget) return
    if (reason.trim().length < 5) {
      toast.error('دلیل رد باید حداقل ۵ کاراکتر باشد')
      return
    }
    setBusyId(rejectTarget.id)
    try {
      const res = await fetch(`/api/admin/resume-review/${rejectTarget.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', reason }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در رد رزومه')
        return
      }
      setProfiles((prev) => prev.filter((p) => p.id !== rejectTarget.id))
      toast.success(`رزومه‌ی ${rejectTarget.user.fullName} به وکیل بازگردانده شد`)
      setRejectTarget(null)
      setReason('')
    } finally {
      setBusyId(null)
    }
  }

  if (profiles.length === 0) {
    return <EmptyState art="inbox" title="صف بررسی خالی است" description="در حال حاضر رزومه‌ای در انتظار بررسی نیست." />
  }

  return (
    <div className="space-y-4">
      {profiles.map((profile) => (
        <Card key={profile.id}>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{profile.user.fullName}</CardTitle>
            <Badge variant="primary">در صف بررسی</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {profile.specialties.map((s) => (
                <Badge key={s.id} variant="secondary">{s.label}</Badge>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">{profile.bio}</p>
            <div className="text-xs text-muted-foreground">
              شماره پروانه: {profile.licenseNumber || '—'} · کانون: {profile.barAssociation || '—'} · شهر: {profile.city || '—'}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/vakil/${profile.slug}?preview=1`} target="_blank">پیش‌نمایش</Link>
              </Button>
              <Button size="sm" variant="primary" disabled={busyId === profile.id} onClick={() => approve(profile)}>
                تأیید و انتشار
              </Button>
              <Button size="sm" variant="destructive" disabled={busyId === profile.id} onClick={() => setRejectTarget(profile)}>
                رد و بازگشت برای اصلاح
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>دلیل بازگشت برای اصلاح</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Textarea
              rows={4}
              placeholder="مثلاً: شماره پروانه ناقص است / نمونه پرونده شامل اطلاعات هویتی موکل است"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>لغو</Button>
            <Button variant="primary" disabled={!!busyId} onClick={submitReject}>ثبت و بازگشت به وکیل</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
