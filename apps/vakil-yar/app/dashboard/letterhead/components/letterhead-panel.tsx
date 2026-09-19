'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Card, CardContent, CardHeader, CardTitle, Badge, Input, Label, Textarea, KeenIcon,
  FileUpload, buttonVariants,
} from '@atlas/ui'
import { PrintButton } from '@atlas/print'
import { JalaliDatePicker } from '@atlas/persian-date'
import { LetterheadDocument, type LetterheadTemplateMode } from './letterhead-document'

export interface LetterheadContextData {
  fullName: string
  roleLabel: string
  licenseNumber: string | null
  barAssociation: string | null
  officeAddress: string | null
  contactPhone: string | null
  contactEmail: string | null
  letterhead: { fileUrl: string; stampUrl: string | null } | null
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function LetterheadPanel({
  context,
  canUploadCustom,
}: {
  context: LetterheadContextData
  canUploadCustom: boolean
}) {
  const [fileUrl, setFileUrl] = useState<string | null>(context.letterhead?.fileUrl ?? null)
  const [stampUrl, setStampUrl] = useState<string | null>(context.letterhead?.stampUrl ?? null)
  const [template, setTemplate] = useState<LetterheadTemplateMode>(
    canUploadCustom && context.letterhead?.fileUrl ? 'custom' : 'default',
  )

  const [title, setTitle] = useState('')
  const [body, setBody] = useState(
    'ریاست محترم شعبه ۱۴ دادگاه عمومی حقوقی\n\nبا سلام و احترام، در خصوص پرونده‌ی کلاسه ... به وکالت از موکل، مراتب ذیل را به استحضار می‌رساند …',
  )
  const [dateIso, setDateIso] = useState(todayIso())
  const [referenceNumber, setReferenceNumber] = useState('')
  const [attachment, setAttachment] = useState('')

  const activeMode: LetterheadTemplateMode = canUploadCustom && template === 'custom' && fileUrl ? 'custom' : 'default'

  async function saveLetterhead(patch: { fileUrl?: string; stampUrl?: string }) {
    try {
      const res = await fetch('/api/letterhead', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ذخیره‌ی سربرگ')
        return false
      }
      return true
    } catch {
      toast.error('خطا در ذخیره‌ی سربرگ')
      return false
    }
  }

  async function onLetterheadUploaded(url: string) {
    const ok = await saveLetterhead({ fileUrl: url })
    if (ok) {
      setFileUrl(url)
      setTemplate('custom')
      toast.success('سربرگ اختصاصی ذخیره شد')
    }
  }

  async function onStampUploaded(url: string) {
    const ok = await saveLetterhead({ stampUrl: url })
    if (ok) {
      setStampUrl(url)
      toast.success('مهر ذخیره شد')
    }
  }

  return (
    <div className="space-y-5">
      {/* پنل ویرایش — موقع چاپ کامل مخفی می‌شود، فقط سند پایین صفحه چاپ می‌گیرد */}
      <div className="grid gap-5 print-hidden lg:grid-cols-3">
        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle>انتخاب قالب</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <button
                type="button"
                onClick={() => setTemplate('default')}
                className={`w-full rounded-lg border p-3 text-start transition-colors ${
                  activeMode === 'default' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
                }`}
              >
                <p className="text-sm font-medium">سربرگ پیش‌فرض سامانه</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  ساخته‌شده از نام، پایه و پروانه‌ی شما
                </p>
              </button>

              {canUploadCustom ? (
                <>
                  <button
                    type="button"
                    disabled={!fileUrl}
                    onClick={() => fileUrl && setTemplate('custom')}
                    className={`w-full rounded-lg border p-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      activeMode === 'custom' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <p className="text-sm font-medium">سربرگ اختصاصی</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {fileUrl ? 'تصویر بارگذاری‌شده‌ی شما' : 'هنوز بارگذاری نشده'}
                    </p>
                  </button>

                  <FileUpload
                    bucket="letterheads"
                    folder="letterhead"
                    accept="image/*"
                    maxSize={5}
                    autoUpload
                    label={fileUrl ? 'جایگزینی سربرگ اختصاصی' : 'بارگذاری سربرگ اختصاصی'}
                    value={fileUrl ?? undefined}
                    onUploadComplete={(url) => onLetterheadUploaded(url)}
                  />
                </>
              ) : (
                <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                  بارگذاری سربرگ اختصاصی ویژه‌ی طرح طلایی وکیل مستقل است.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>مهر وکالت</CardTitle>
              {stampUrl ? <Badge variant="success" appearance="light" size="sm">بارگذاری‌شده</Badge> : null}
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-input bg-muted/30">
                {stampUrl ? (
                  <img src={stampUrl} alt="مهر" className="h-20 w-20 object-contain" />
                ) : (
                  <div className="flex size-20 items-center justify-center rounded-full border-2 border-primary/40 text-center text-[9px] leading-3 text-primary/70">
                    مهر و امضای<br />وکیل دادگستری
                  </div>
                )}
              </div>

              {canUploadCustom ? (
                <>
                  <FileUpload
                    bucket="letterheads"
                    folder="stamp"
                    accept="image/*"
                    maxSize={5}
                    autoUpload
                    disabled={!fileUrl}
                    label="بارگذاری تصویر مهر"
                    value={stampUrl ?? undefined}
                    onUploadComplete={(url) => onStampUploaded(url)}
                  />
                  {!fileUrl && (
                    <p className="text-[11px] text-muted-foreground">
                      ابتدا سربرگ اختصاصی را بارگذاری کنید — مهر جزئی از همان سربرگ ذخیره می‌شود.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  بارگذاری مهر همراه با سربرگ اختصاصی، ویژه‌ی طرح طلایی است. با سربرگ پیش‌فرض، جای مهر خالی چاپ می‌شود.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle>متن نامه</CardTitle>
            <PrintButton className={buttonVariants({ variant: 'primary', size: 'sm' })}>
              <KeenIcon icon="printer" /> چاپ
            </PrintButton>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>تاریخ</Label>
                <JalaliDatePicker value={dateIso} onChange={setDateIso} />
              </div>
              <div className="space-y-1.5">
                <Label>شماره</Label>
                <Input value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} placeholder="مثلاً ۱۰۲۴" />
              </div>
              <div className="space-y-1.5">
                <Label>پیوست</Label>
                <Input value={attachment} onChange={(e) => setAttachment(e.target.value)} placeholder="ندارد" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>عنوان مکاتبه</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً لایحه‌ی دفاعیه" />
            </div>
            <div className="space-y-1.5">
              <Label>متن</Label>
              <Textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} />
            </div>
          </CardContent>
        </Card>
      </div>

      <LetterheadDocument
        mode={activeMode}
        fullName={context.fullName}
        roleLabel={context.roleLabel}
        licenseNumber={context.licenseNumber}
        barAssociation={context.barAssociation}
        officeAddress={context.officeAddress}
        contactPhone={context.contactPhone}
        contactEmail={context.contactEmail}
        customFileUrl={fileUrl}
        stampUrl={stampUrl}
        dateIso={dateIso}
        referenceNumber={referenceNumber}
        attachment={attachment}
        title={title}
        body={body}
      />
    </div>
  )
}
