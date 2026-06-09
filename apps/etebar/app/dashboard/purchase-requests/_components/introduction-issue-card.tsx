'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { toJalali } from '@atlas/persian-date'
import { toast } from 'sonner'
import { FileText, AlertCircle, CheckCircle2 } from 'lucide-react'

interface IntroductionIssueCardProps {
  purchaseRequest: {
    id: string
    status: string
    personnelId: string
    supplierId: string
    personnel: {
      firstName: string
      lastName: string
    }
    supplier: {
      name: string
    }
    creditInfo?: {
      availableCredit: number
    }
  }
  userRole?: string
}

export function IntroductionIssueCard({ purchaseRequest, userRole }: IntroductionIssueCardProps) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const queryClient = useQueryClient()

  const issueMutation = useMutation({
    mutationFn: async (data: { note?: string }) => {
      const res = await fetch('/api/introductions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personnelId: purchaseRequest.personnelId,
          supplierId: purchaseRequest.supplierId,
          purchaseRequestId: purchaseRequest.id,
          note: data.note || undefined,
        }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'خطا در صدور معرفی‌نامه')
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success('معرفی‌نامه با موفقیت صادر شد')
      queryClient.invalidateQueries({ queryKey: ['purchase-requests', purchaseRequest.id] })
      setOpen(false)
      setNote('')
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleIssue = () => {
    issueMutation.mutate({ note: note.trim() || undefined })
  }

  const availableCredit = purchaseRequest.creditInfo?.availableCredit ?? 0
  const expiryDate = new Date()
  expiryDate.setDate(expiryDate.getDate() + 14)

  const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN'].includes(userRole || '')

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          دریافت معرفی‌نامه
        </CardTitle>
        <CardDescription>صدور معرفی‌نامه برای این درخواست خرید</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {availableCredit <= 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>پرسنل اعتبار کافی ندارد</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">پرسنل:</span>
            <span className="font-medium">{purchaseRequest.personnel.firstName} {purchaseRequest.personnel.lastName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">فروشگاه:</span>
            <span className="font-medium">{purchaseRequest.supplier.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">اعتبار باقیمانده:</span>
            <Badge variant="success">{availableCredit.toLocaleString()} ریال</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">اعتبار در دسترس تا:</span>
            <span className="font-medium">{toJalali(expiryDate)}</span>
          </div>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="w-full" disabled={availableCredit <= 0}>
              <CheckCircle2 className="me-2 h-4 w-4" />
              صدور معرفی‌نامه
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>تأیید صدور معرفی‌نامه</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-sm text-muted-foreground">
                معرفی‌نامه با اعتبار {availableCredit.toLocaleString()} ریال برای {purchaseRequest.personnel.firstName} {purchaseRequest.personnel.lastName} صادر می‌شود.
              </p>
              {isAdmin && (
                <div className="space-y-2">
                  <Label htmlFor="note">یادداشت (اختیاری)</Label>
                  <Textarea
                    id="note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="یادداشت خود را وارد کنید..."
                    rows={3}
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>انصراف</Button>
              <Button onClick={handleIssue} disabled={issueMutation.isPending}>
                {issueMutation.isPending ? 'در حال صدور...' : 'تأیید و صدور'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
