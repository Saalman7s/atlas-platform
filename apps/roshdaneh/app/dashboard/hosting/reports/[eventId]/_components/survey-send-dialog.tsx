'use client'

import { useState } from 'react'
import { Button } from '@atlas/ui'
import { Label } from '@atlas/ui'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter,
} from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { useCreateCampaign } from '@/bonyad/hooks/use-sms-campaigns'

export function SurveySendDialog({ eventId, publicBaseUrlSet }: { eventId: string; publicBaseUrlSet: boolean }) {
  const [open, setOpen] = useState(false)
  const [audience, setAudience] = useState<'SUPERVISORS' | 'ALL'>('SUPERVISORS')
  const createMutation = useCreateCampaign(eventId)

  async function handleSend() {
    await createMutation.mutateAsync({ eventId, kind: 'SURVEY', audience })
    setOpen(false)
  }

  return (
    <>
      <Button variant="outline" size="sm" disabled={!publicBaseUrlSet} title={!publicBaseUrlSet ? 'ابتدا آدرس عمومی را در تنظیمات ثبت کنید' : undefined} onClick={() => setOpen(true)}>
        ارسال پیامک نظرسنجی
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ارسال پیامک نظرسنجی</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>گیرندگان</Label>
              <Select value={audience} onValueChange={(v) => setAudience(v as typeof audience)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SUPERVISORS">فقط سرپرست‌ها</SelectItem>
                  <SelectItem value="ALL">همه‌ی دارندگان موبایل</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              فقط میهمانانی که حضور داشته‌اند، موبایل معتبر دارند و قبلاً نظرسنجی نکرده‌اند دریافت می‌کنند.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>لغو</Button>
            <Button type="button" variant="primary" disabled={createMutation.isPending} onClick={handleSend}>
              {createMutation.isPending ? 'در حال ارسال...' : 'ارسال'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
